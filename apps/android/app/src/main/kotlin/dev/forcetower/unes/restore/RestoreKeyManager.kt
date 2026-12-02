package dev.forcetower.unes.restore

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.auth.domain.model.LoginError
import dev.forcetower.melon.feature.auth.domain.usecase.BeginRestoreKeyLoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.CompleteRestoreKeyLoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.DeactivateRestoreKeyUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.GetRestoreKeyRegistrationOptionsUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.RegisterRestoreKeyUseCase
import dev.forcetower.unes.BuildConfig
import dev.forcetower.unes.restore.RestoreCredentialClient.RestoreCredentialException
import dev.forcetower.unes.webauthn.decodeAssertion
import dev.forcetower.unes.webauthn.decodeAttestation
import dev.forcetower.unes.webauthn.encodeRequestJson
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

// Best-effort Block Store restore keys; off in scenario/benchmark builds, which only reach the mock.
@Singleton
internal class RestoreKeyManager @Inject constructor(
    private val client: RestoreCredentialClient,
    private val marker: RestoreKeyMarker,
    private val getRegistrationOptions: GetRestoreKeyRegistrationOptionsUseCase,
    private val registerRestoreKey: RegisterRestoreKeyUseCase,
    private val deactivateRestoreKey: DeactivateRestoreKeyUseCase,
    private val beginRestoreLogin: BeginRestoreKeyLoginUseCase,
    private val completeRestoreLogin: CompleteRestoreKeyLoginUseCase,
    logger: Logger,
) {
    private val log = logger.withTag("RestoreKeyManager")
    private val localKey = Mutex()

    suspend fun ensureEnrolled() {
        if (BuildConfig.SCENARIO) return
        localKey.withLock {
            if (marker.exists()) return
            bestEffort("enrollment") {
                val options = getRegistrationOptions().valueOrFail("options")
                val attestation = decodeAttestation(client.create(options.requestJson))
                registerRestoreKey(attestation).valueOrFail("verification")
                marker.write()
                log.i { "restore key enrolled" }
            }
        }
    }

    suspend fun restoreSession() {
        if (BuildConfig.SCENARIO) return
        bestEffort("sign-in") {
            val challenge = beginRestoreLogin().valueOrFail("options")
            val responseJson = client.get(encodeRequestJson(challenge)) ?: run {
                log.i { "no restore key on this device" }
                return
            }
            val outcome = completeRestoreLogin(challenge.sessionId, decodeAssertion(responseJson))
            if (outcome is Outcome.Err && outcome.error == LoginError.Kind.InvalidCredentials) {
                // The server retired this key; drop it so later launches stop retrying it.
                client.clear()
            }
            outcome.valueOrFail("verification")
            log.i { "session restored" }
        }
    }

    // The DELETE needs the session's bearer, so this runs before the sign-out.
    suspend fun deactivateOnServer() {
        if (BuildConfig.SCENARIO) return
        bestEffort("deactivation") { deactivateRestoreKey().valueOrFail("deactivation") }
    }

    suspend fun forgetLocally() {
        if (BuildConfig.SCENARIO) return
        localKey.withLock {
            marker.delete()
            bestEffort("removal") { client.clear() }
        }
    }

    private inline fun bestEffort(
        step: String,
        block: () -> Unit,
    ) {
        try {
            block()
        } catch (e: CancellationException) {
            throw e
        } catch (e: RestoreCredentialException.Unsupported) {
            log.i { "restore key $step skipped: unsupported on this device" }
        } catch (e: Exception) {
            log.w(throwable = e) { "restore key $step failed" }
        }
    }

    private fun <T> Outcome<T, *>.valueOrFail(step: String): T =
        when (this) {
            is Outcome.Ok -> value
            is Outcome.Err -> throw StepFailed("$step: $error")
        }

    private class StepFailed(
        message: String,
    ) : Exception(message)
}
