package dev.forcetower.melon.feature.auth

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.AuthTokenSource
import dev.forcetower.melon.core.network.NetworkGraph
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.melon.core.session.domain.model.User
import dev.forcetower.melon.core.session.domain.model.UserCredentials
import dev.forcetower.melon.feature.auth.data.network.AuthService
import dev.forcetower.melon.feature.auth.data.repository.AuthRepositoryImpl
import dev.forcetower.melon.feature.auth.domain.model.LoginError
import dev.forcetower.melon.feature.auth.domain.model.RestoreKeyChallenge
import dev.forcetower.melon.feature.auth.domain.usecase.BeginRestoreKeyLoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.CompleteRestoreKeyLoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.LoginUseCase
import io.ktor.client.HttpClient
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.MockRequestHandleScope
import io.ktor.client.engine.mock.respond
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.HttpRequestData
import io.ktor.client.request.HttpResponseData
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.http.content.TextContent
import io.ktor.http.headersOf
import io.ktor.serialization.kotlinx.json.json
import io.ktor.utils.io.ByteReadChannel
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject

class LoginFlowTest {

    @Test
    fun login_success_persists_session_and_emits_authenticated() =
        runTest {
            val sessionStore = RecordingSessionStore()
            val useCase = buildUseCase(sessionStore) { _ ->
                jsonResponse(
                    """
                {
                  "ok": true,
                  "message": "Login successful",
                  "data": {
                    "accessToken": "access-123",
                    "refreshToken": "refresh-456",
                    "user": { "id": "user-1", "name": "Alice", "imageUrl": null }
                  },
                  "error": null
                }
                    """.trimIndent(),
                    HttpStatusCode.OK,
                )
            }

            val result = useCase("alice", "hunter2")

            assertIs<Outcome.Ok<Unit>>(result)
            assertEquals("access-123", sessionStore.lastAccessToken)
            assertEquals("refresh-456", sessionStore.lastRefreshToken)
            assertEquals(User("user-1", "Alice", null), sessionStore.lastUser)
            assertEquals("alice", sessionStore.lastUsername)
            assertEquals("hunter2", sessionStore.lastPassword)
            assertEquals(
                AuthState.Authenticated(User("user-1", "Alice", null)),
                sessionStore.authState.value,
            )
        }

    @Test
    fun login_invalid_credentials_maps_to_domain_error() =
        runTest {
            val sessionStore = RecordingSessionStore()
            val useCase = buildUseCase(sessionStore) { _ ->
                jsonResponse(
                    """{"ok":false,"message":"Invalid credentials","data":null,"error":null}""",
                    HttpStatusCode.BadRequest,
                )
            }

            val result = useCase("alice", "wrong")

            assertEquals(Outcome.Err(LoginError.Kind.InvalidCredentials), result)
            assertNull(sessionStore.lastAccessToken)
        }

    @Test
    fun relogin_as_a_different_account_keeps_the_stored_session() =
        runTest {
            val stored = User("user-0", "Bruno", null)
            val sessionStore = RecordingSessionStore(storedUser = stored)
            val useCase =
                buildUseCase(sessionStore) { _ -> jsonResponse(loginOk(userId = "user-1"), HttpStatusCode.OK) }

            val result = useCase("alice", "hunter2")

            assertEquals(Outcome.Err(LoginError.Kind.DifferentAccount), result)
            assertEquals(STORED_ACCESS_TOKEN, sessionStore.lastAccessToken)
            assertEquals(stored, sessionStore.lastUser)
            assertNull(sessionStore.lastPassword)
        }

    @Test
    fun relogin_as_the_same_account_swaps_the_tokens() =
        runTest {
            val sessionStore = RecordingSessionStore(storedUser = User("user-1", "Alice", null))
            val useCase =
                buildUseCase(sessionStore) { _ -> jsonResponse(loginOk(userId = "user-1"), HttpStatusCode.OK) }

            val result = useCase("alice", "hunter2")

            assertIs<Outcome.Ok<Unit>>(result)
            assertEquals("access-123", sessionStore.lastAccessToken)
        }

    @Test
    fun restore_key_login_persists_the_session_without_portal_credentials() =
        runTest {
            val sessionStore = RecordingSessionStore()
            val bodies = mutableMapOf<String, JsonObject>()
            val repository = buildRepository(sessionStore) { request ->
                assertEquals(HttpMethod.Post, request.method)
                val body = assertIs<TextContent>(request.body).text
                bodies[request.url.encodedPath] = Json.decodeFromString<JsonObject>(body)
                when (request.url.encodedPath) {
                    "/api/restore-key/authenticate/options" -> jsonResponse(
                        """{"ok":true,"data":{"options":$RESTORE_REQUEST_OPTIONS,"sessionId":"restore-session"}}""",
                        HttpStatusCode.OK,
                    )
                    "/api/restore-key/authenticate/verify" -> jsonResponse(
                        loginOk(userId = "user-1"),
                        HttpStatusCode.OK,
                    )
                    else -> error("unexpected ${request.url.encodedPath}")
                }
            }

            val challenge = assertIs<Outcome.Ok<RestoreKeyChallenge>>(BeginRestoreKeyLoginUseCase(repository)()).value
            val result = CompleteRestoreKeyLoginUseCase(repository)(challenge.sessionId, RESTORE_ASSERTION)

            assertEquals(Outcome.Ok(User("user-1", "Alice", null)), result)
            assertEquals("restore-session", challenge.sessionId)
            assertEquals(
                Json.parseToJsonElement(RESTORE_REQUEST_OPTIONS),
                Json.parseToJsonElement(challenge.requestJson),
            )
            assertEquals(JsonObject(emptyMap()), bodies["/api/restore-key/authenticate/options"])
            assertEquals(
                Json.decodeFromString<JsonObject>(
                    """{ "sessionId": "restore-session", "response": $RESTORE_ASSERTION }""",
                ),
                bodies["/api/restore-key/authenticate/verify"],
            )
            assertEquals("access-123", sessionStore.lastAccessToken)
            assertEquals("refresh-456", sessionStore.lastRefreshToken)
            assertEquals(AuthState.Authenticated(User("user-1", "Alice", null)), sessionStore.authState.value)
            assertNull(sessionStore.lastUsername)
            assertNull(sessionStore.lastPassword)
        }

    @Test
    fun a_revoked_restore_key_is_rejected_without_a_session() =
        runTest {
            val sessionStore = RecordingSessionStore()
            val repository = buildRepository(sessionStore) { _ ->
                jsonResponse(
                    """{"ok":false,"message":"Unknown restore key","data":null}""",
                    HttpStatusCode.Unauthorized,
                )
            }

            val result = CompleteRestoreKeyLoginUseCase(repository)("restore-session", RESTORE_ASSERTION)

            assertEquals(Outcome.Err(LoginError.Kind.InvalidCredentials), result)
            assertNull(sessionStore.lastAccessToken)
            assertEquals(AuthState.Unauthenticated, sessionStore.authState.value)
        }

    @Test
    fun a_restore_response_that_is_not_a_json_object_is_never_sent() =
        runTest {
            val sessionStore = RecordingSessionStore()
            val repository = buildRepository(sessionStore) { request -> error("unexpected ${request.url.encodedPath}") }

            val result = CompleteRestoreKeyLoginUseCase(repository)("restore-session", "[]")

            assertEquals(Outcome.Err(LoginError.Kind.Unexpected), result)
            assertEquals(AuthState.Unauthenticated, sessionStore.authState.value)
        }

    private fun loginOk(userId: String): String =
        """
        {
          "ok": true,
          "data": {
            "accessToken": "access-123",
            "refreshToken": "refresh-456",
            "user": { "id": "$userId", "name": "Alice", "imageUrl": null }
          }
        }
        """.trimIndent()

    private fun buildUseCase(
        sessionStore: SessionStore,
        handler: suspend MockRequestHandleScope.(HttpRequestData) -> HttpResponseData,
    ): LoginUseCase = LoginUseCase(buildRepository(sessionStore, handler))

    private fun buildRepository(
        sessionStore: SessionStore,
        handler: suspend MockRequestHandleScope.(HttpRequestData) -> HttpResponseData,
    ): AuthRepositoryImpl {
        val json = NetworkGraph.json()
        val client = HttpClient(MockEngine(handler)) {
            expectSuccess = false
            install(ContentNegotiation) { json(json) }
        }
        return AuthRepositoryImpl(AuthService(client), sessionStore, json, Logger)
    }

    private fun MockRequestHandleScope.jsonResponse(
        body: String,
        status: HttpStatusCode,
    ): HttpResponseData =
        respond(
            content = ByteReadChannel(body),
            status = status,
            headers = headersOf(HttpHeaders.ContentType, "application/json"),
        )
}

private const val STORED_ACCESS_TOKEN = "stored-access"

private val RESTORE_REQUEST_OPTIONS =
    """
    {
      "challenge": "restore-challenge",
      "rpId": "restore.example.invalid",
      "timeout": 60000,
      "userVerification": "discouraged",
      "allowCredentials": [],
      "hints": ["client-device"]
    }
    """.trimIndent()

// Shaped like `RestoreCredential.authenticationResponseJson`.
private val RESTORE_ASSERTION =
    """
    {
      "id": "restore-key-id",
      "rawId": "restore-key-id",
      "type": "public-key",
      "authenticatorAttachment": null,
      "response": {
        "clientDataJSON": "client-data",
        "authenticatorData": "authenticator-data",
        "signature": "signature",
        "userHandle": "user-handle"
      },
      "clientExtensionResults": {}
    }
    """.trimIndent()

private class RecordingSessionStore(
    storedUser: User? = null,
) : SessionStore,
    AuthTokenSource {
    var lastAccessToken: String? = storedUser?.let { STORED_ACCESS_TOKEN }
    var lastRefreshToken: String? = null
    var lastUser: User? = storedUser
    var lastUsername: String? = null
    var lastPassword: String? = null
    var loggedOut: Boolean = false

    private val _authState = MutableStateFlow<AuthState>(
        storedUser?.let { AuthState.Authenticated(it) } ?: AuthState.Unauthenticated,
    )
    override val authState: StateFlow<AuthState> = _authState

    private val _sessionInvalid = MutableStateFlow(false)
    override val sessionInvalid: StateFlow<Boolean> = _sessionInvalid

    override suspend fun getAccessToken(): String? = lastAccessToken

    override suspend fun getRefreshToken(): String? = lastRefreshToken

    override suspend fun replaceTokens(
        staleAccessToken: String,
        accessToken: String,
        refreshToken: String,
    ): Boolean {
        if (lastAccessToken != staleAccessToken) return false
        lastAccessToken = accessToken
        lastRefreshToken = refreshToken
        return true
    }

    override suspend fun setSessionInvalid(invalid: Boolean) {
        _sessionInvalid.value = invalid
    }

    private val _credentialsInvalid = MutableStateFlow(false)
    override val credentialsInvalid: StateFlow<Boolean> = _credentialsInvalid

    private val _upstreamUsername = MutableStateFlow<String?>(null)
    override val upstreamUsername: StateFlow<String?> = _upstreamUsername

    override suspend fun setCredentialsInvalid(invalid: Boolean) {
        _credentialsInvalid.value = invalid
    }

    override suspend fun setUpstreamUsername(username: String) {
        _upstreamUsername.value = username
    }

    override suspend fun currentAuthState(): AuthState = _authState.value

    override suspend fun persist(
        accessToken: String,
        refreshToken: String,
        user: User,
        username: String?,
        password: String?,
    ) {
        lastAccessToken = accessToken
        lastRefreshToken = refreshToken
        lastUser = user
        lastUsername = username
        lastPassword = password
        _authState.value = AuthState.Authenticated(user)
    }

    override suspend fun getCredentials(): UserCredentials? = null

    override fun observeCredentials(): Flow<UserCredentials?> = flowOf(null)

    override suspend fun updateUpstreamCredentials(
        username: String,
        password: String,
    ) {
        lastUsername = username
        lastPassword = password
    }

    override suspend fun logout() {
        lastAccessToken = null
        lastRefreshToken = null
        lastUser = null
        lastUsername = null
        lastPassword = null
        loggedOut = true
        _authState.value = AuthState.Unauthenticated
    }
}
