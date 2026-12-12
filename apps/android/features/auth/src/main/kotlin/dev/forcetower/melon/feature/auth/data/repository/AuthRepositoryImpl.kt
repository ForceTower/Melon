package dev.forcetower.melon.feature.auth.data.repository

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.ApiEnvelope
import dev.forcetower.melon.core.network.NetworkError
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.melon.core.session.domain.model.User
import dev.forcetower.melon.feature.auth.data.dto.CompanionSessionRequest
import dev.forcetower.melon.feature.auth.data.dto.LoginRequest
import dev.forcetower.melon.feature.auth.data.dto.LoginResponse
import dev.forcetower.melon.feature.auth.data.dto.PasskeyAuthOptionsRequest
import dev.forcetower.melon.feature.auth.data.dto.PasskeyAuthOptionsResponse
import dev.forcetower.melon.feature.auth.data.dto.PasskeyAuthVerifyRequest
import dev.forcetower.melon.feature.auth.data.dto.RestoreKeyAuthOptionsResponse
import dev.forcetower.melon.feature.auth.data.dto.RestoreKeyAuthVerifyRequest
import dev.forcetower.melon.feature.auth.data.mapper.toDomain
import dev.forcetower.melon.feature.auth.data.mapper.toDto
import dev.forcetower.melon.feature.auth.data.network.AuthService
import dev.forcetower.melon.feature.auth.domain.model.CompanionSessionError
import dev.forcetower.melon.feature.auth.domain.model.CompanionSessionGrant
import dev.forcetower.melon.feature.auth.domain.model.LoginError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAssertion
import dev.forcetower.melon.feature.auth.domain.model.PasskeyChallenge
import dev.forcetower.melon.feature.auth.domain.model.RestoreKeyChallenge
import dev.forcetower.melon.feature.auth.domain.repository.AuthRepository
import io.ktor.client.call.body
import io.ktor.client.statement.HttpResponse
import io.ktor.http.HttpStatusCode
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.CancellationException
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject

@Singleton
internal class AuthRepositoryImpl @Inject constructor(
    private val api: AuthService,
    private val sessionStore: SessionStore,
    private val json: Json,
    logger: Logger,
) : AuthRepository {

    private val log = logger.withTag("AuthRepositoryImpl")

    override suspend fun login(
        username: String,
        password: String,
    ): Outcome<User, LoginError> =
        try {
            log.i { "login attempt username=$username" }
            val response = api.login(LoginRequest(username, password))
            handleLoginResponse(response, username, password)
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (ex: NetworkError.Tls) {
            log.w(throwable = ex) { "login failed: TLS — ${ex.message}" }
            Outcome.Err(ex.toLoginError())
        } catch (ex: SerializationException) {
            log.e(throwable = ex) { "login failed: envelope deserialization" }
            Outcome.Err(LoginError.Kind.Unexpected)
        } catch (ex: Throwable) {
            log.w(throwable = ex) { "login failed: transport" }
            Outcome.Err(LoginError.Kind.NoConnection)
        }

    override suspend fun beginPasskeyLogin(username: String?): Outcome<PasskeyChallenge, LoginError> {
        log.i { "passkey begin username=${username ?: "<discoverable>"}" }
        return beginAssertion(
            label = "passkey",
            request = { api.passkeyAuthOptions(PasskeyAuthOptionsRequest(username)) },
            toDomain = PasskeyAuthOptionsResponse::toDomain,
        )
    }

    override suspend fun completePasskeyLogin(
        sessionId: String,
        assertion: PasskeyAssertion,
    ): Outcome<User, LoginError> {
        log.i { "passkey complete sessionId=$sessionId" }
        return completeAssertion("passkey") {
            api.passkeyAuthVerify(PasskeyAuthVerifyRequest(sessionId = sessionId, response = assertion.toDto()))
        }
    }

    override suspend fun beginRestoreKeyLogin(): Outcome<RestoreKeyChallenge, LoginError> {
        log.i { "restore key begin" }
        return beginAssertion(
            label = "restore key",
            request = { api.restoreKeyAuthOptions() },
            toDomain = RestoreKeyAuthOptionsResponse::toDomain,
        )
    }

    override suspend fun completeRestoreKeyLogin(
        sessionId: String,
        responseJson: String,
    ): Outcome<User, LoginError> {
        log.i { "restore key complete sessionId=$sessionId" }
        return completeAssertion("restore key") {
            val credential = json.decodeFromString<JsonObject>(responseJson)
            api.restoreKeyAuthVerify(RestoreKeyAuthVerifyRequest(sessionId = sessionId, response = credential))
        }
    }

    override suspend fun mintCompanionSession(
        machineId: String?,
    ): Outcome<CompanionSessionGrant, CompanionSessionError> {
        val refreshToken = sessionStore.getRefreshToken()
        if (sessionStore.getAccessToken() == null || refreshToken.isNullOrEmpty()) {
            log.w { "companion session skipped: no refreshable session" }
            return Outcome.Err(CompanionSessionError.NotSignedIn)
        }
        return try {
            var response = api.companionSession(CompanionSessionRequest(refreshToken, machineId))
            // A rotated access token replays the request with the spent refresh token still in its body.
            val rotated = sessionStore.getRefreshToken()
            if (response.status == HttpStatusCode.Forbidden && !rotated.isNullOrEmpty() && rotated != refreshToken) {
                response = api.companionSession(CompanionSessionRequest(rotated, machineId))
            }
            when (val status = response.status.value) {
                in 200..299 -> {
                    val payload = response.body<ApiEnvelope<LoginResponse>>().data ?: run {
                        log.w { "companion session 2xx with null data" }
                        return Outcome.Err(CompanionSessionError.Unexpected)
                    }
                    log.i { "companion session ok userId=${payload.user.id}" }
                    Outcome.Ok(
                        CompanionSessionGrant(
                            accessToken = payload.accessToken,
                            refreshToken = payload.refreshToken,
                            user = payload.user.toDomain(),
                        ),
                    )
                }
                401, 403 -> {
                    log.w { "companion session rejected status=$status" }
                    Outcome.Err(CompanionSessionError.Rejected)
                }
                429 -> {
                    log.w { "companion session rate limited" }
                    Outcome.Err(CompanionSessionError.RateLimited)
                }
                else -> {
                    log.w { "companion session unexpected status $status" }
                    Outcome.Err(CompanionSessionError.Unexpected)
                }
            }
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (ex: SerializationException) {
            log.e(throwable = ex) { "companion session failed: deserialization" }
            Outcome.Err(CompanionSessionError.Unexpected)
        } catch (ex: Throwable) {
            log.w(throwable = ex) { "companion session failed: transport" }
            Outcome.Err(CompanionSessionError.NoConnection)
        }
    }

    private suspend inline fun <reified T, R> beginAssertion(
        label: String,
        request: suspend () -> HttpResponse,
        toDomain: (T) -> R,
    ): Outcome<R, LoginError> =
        try {
            val response = request()
            when (val status = response.status.value) {
                in 200..299 -> {
                    val envelope = response.body<ApiEnvelope<T>>()
                    val payload = envelope.data ?: run {
                        log.w { "$label begin 2xx with null data" }
                        return Outcome.Err(LoginError.Kind.Unexpected)
                    }
                    Outcome.Ok(toDomain(payload))
                }
                in 500..599 -> {
                    val envelope = runCatching { response.body<ApiEnvelope<T>>() }.getOrNull()
                    log.w { "$label begin server $status message=${envelope?.message ?: "<none>"}" }
                    Outcome.Err(LoginError.Server(envelope?.message))
                }
                else -> {
                    log.w { "$label begin unexpected status $status" }
                    Outcome.Err(LoginError.Kind.Unexpected)
                }
            }
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (ex: NetworkError.Tls) {
            log.w(throwable = ex) { "$label begin failed: TLS — ${ex.message}" }
            Outcome.Err(ex.toLoginError())
        } catch (ex: SerializationException) {
            log.e(throwable = ex) { "$label begin failed: deserialization" }
            Outcome.Err(LoginError.Kind.Unexpected)
        } catch (ex: Throwable) {
            log.w(throwable = ex) { "$label begin failed: transport" }
            Outcome.Err(LoginError.Kind.NoConnection)
        }

    private suspend fun completeAssertion(
        label: String,
        request: suspend () -> HttpResponse,
    ): Outcome<User, LoginError> =
        try {
            val response = request()
            when (val status = response.status.value) {
                in 200..299 -> persistSessionWithoutCredentials(label, response.body())
                401 -> {
                    log.w { "$label complete: rejected by server" }
                    Outcome.Err(LoginError.Kind.InvalidCredentials)
                }
                in 500..599 -> {
                    val envelope = runCatching { response.body<ApiEnvelope<LoginResponse>>() }.getOrNull()
                    log.w { "$label complete server $status message=${envelope?.message ?: "<none>"}" }
                    Outcome.Err(LoginError.Server(envelope?.message))
                }
                else -> {
                    log.w { "$label complete unexpected status $status" }
                    Outcome.Err(LoginError.Kind.Unexpected)
                }
            }
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (ex: NetworkError.Tls) {
            log.w(throwable = ex) { "$label complete failed: TLS — ${ex.message}" }
            Outcome.Err(ex.toLoginError())
        } catch (ex: SerializationException) {
            log.e(throwable = ex) { "$label complete failed: deserialization" }
            Outcome.Err(LoginError.Kind.Unexpected)
        } catch (ex: Throwable) {
            log.w(throwable = ex) { "$label complete failed: transport" }
            Outcome.Err(LoginError.Kind.NoConnection)
        }

    private suspend fun handleLoginResponse(
        response: HttpResponse,
        username: String,
        password: String,
    ): Outcome<User, LoginError> {
        val status = response.status.value
        return when (status) {
            in 200..299 -> persistSession(response.body(), username, password)
            400 -> {
                log.w { "login rejected: invalid credentials" }
                Outcome.Err(LoginError.Kind.InvalidCredentials)
            }
            in 500..599 -> {
                val envelope = runCatching { response.body<ApiEnvelope<LoginResponse>>() }.getOrNull()
                log.w { "login server $status message=${envelope?.message ?: "<none>"}" }
                Outcome.Err(LoginError.Server(envelope?.message))
            }
            else -> {
                log.w { "login unexpected status $status" }
                Outcome.Err(LoginError.Kind.Unexpected)
            }
        }
    }

    private suspend fun persistSession(
        envelope: ApiEnvelope<LoginResponse>,
        username: String,
        password: String,
    ): Outcome<User, LoginError> {
        val payload = envelope.data ?: run {
            log.w { "login 2xx with null data (message=${envelope.message})" }
            return Outcome.Err(LoginError.Kind.Unexpected)
        }
        val user = payload.user.toDomain()
        if (isAnotherAccount(user)) return Outcome.Err(LoginError.Kind.DifferentAccount)
        sessionStore.persist(
            accessToken = payload.accessToken,
            refreshToken = payload.refreshToken,
            user = user,
            username = username,
            password = password,
        )
        log.i { "login ok userId=${user.id}" }
        return Outcome.Ok(user)
    }

    // Passkey and restore-key logins don't yield upstream Snowpiercer
    // credentials, so we persist the session without caching them. Background
    // Snowpiercer re-auth will be unavailable until the user logs in with
    // username + password at least once.
    private suspend fun persistSessionWithoutCredentials(
        label: String,
        envelope: ApiEnvelope<LoginResponse>,
    ): Outcome<User, LoginError> {
        val payload = envelope.data ?: run {
            log.w { "$label 2xx with null data (message=${envelope.message})" }
            return Outcome.Err(LoginError.Kind.Unexpected)
        }
        val user = payload.user.toDomain()
        if (isAnotherAccount(user)) return Outcome.Err(LoginError.Kind.DifferentAccount)
        sessionStore.persist(
            accessToken = payload.accessToken,
            refreshToken = payload.refreshToken,
            user = user,
        )
        log.i { "$label ok userId=${user.id}" }
        return Outcome.Ok(user)
    }

    // Signing in over a stored session keeps its local mirror, so only that account may.
    private suspend fun isAnotherAccount(user: User): Boolean {
        val stored = (sessionStore.currentAuthState() as? AuthState.Authenticated)?.user ?: return false
        if (stored.id == user.id) return false
        log.w { "login refused: userId=${user.id} would inherit the local data of userId=${stored.id}" }
        return true
    }
}

private fun NetworkError.Tls.toLoginError(): LoginError =
    when (this) {
        is NetworkError.Tls.Intercepted -> LoginError.TlsIntercepted(displayName)
        is NetworkError.Tls.ClockSkew -> LoginError.TlsClockSkew
        is NetworkError.Tls.Generic -> LoginError.TlsGeneric
    }
