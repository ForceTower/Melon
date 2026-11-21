package dev.forcetower.unes.ui.feature.onboarding.login

import android.app.Activity
import android.content.Context
import androidx.credentials.CreatePublicKeyCredentialRequest
import androidx.credentials.CreatePublicKeyCredentialResponse
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetPublicKeyCredentialOption
import androidx.credentials.PublicKeyCredential
import androidx.credentials.exceptions.CreateCredentialCancellationException
import androidx.credentials.exceptions.CreateCredentialException
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import co.touchlab.kermit.Logger
import dagger.hilt.android.qualifiers.ApplicationContext
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAssertion
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAttestation
import dev.forcetower.melon.feature.auth.domain.model.PasskeyChallenge
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put

/**
 * Bridges the auth module's `PasskeyChallenge` / `PasskeyAssertion` over
 * androidx.credentials.CredentialManager — the Android counterpart of the iOS
 * `PasskeyAuthenticator`. The platform layer already returns base64url-encoded
 * binary fields, which is exactly what the server expects, so we just forward.
 */
@Singleton
internal class PasskeyClient @Inject constructor(
    @ApplicationContext private val context: Context,
    private val json: Json,
    logger: Logger,
) {
    private val log = logger.withTag("PasskeyClient")

    suspend fun assert(
        challenge: PasskeyChallenge,
        activity: Activity,
    ): PasskeyAssertion {
        val requestJson = json.encodeToString(challenge.toRequestOptionsJson())
        val option = GetPublicKeyCredentialOption(requestJson = requestJson)
        val request = GetCredentialRequest(credentialOptions = listOf(option))

        val response = try {
            CredentialManager.create(context).getCredential(activity, request)
        } catch (cancel: GetCredentialCancellationException) {
            throw PasskeyException.NoCredential(cancel)
        } catch (none: NoCredentialException) {
            throw PasskeyException.NoCredential(none)
        } catch (e: GetCredentialException) {
            throw PasskeyException.Unknown(e)
        }

        val credential = response.credential as? PublicKeyCredential
            ?: throw PasskeyException.NoCredential(IllegalStateException("non-public-key credential"))

        return decoded {
            json.decodeFromString<AuthenticationResponseJson>(credential.authenticationResponseJson).toAssertion()
        }
    }

    // Enrolls a brand-new passkey. `requestJson` is the server's verbatim
    // WebAuthn creation options (see `PasskeyRegistrationOptions`). The system
    // credential-create sheet handles the biometric/screen-lock prompt and the
    // save target; when `authenticatorAttachment` is set ("platform" for this
    // device, "cross-platform" for a security key) we pin the JSON's
    // `authenticatorSelection` so the picker skips straight to that kind.
    suspend fun register(
        requestJson: String,
        activity: Activity,
        authenticatorAttachment: String? = null,
    ): PasskeyAttestation {
        val finalJson = applyAuthenticatorAttachment(requestJson, authenticatorAttachment)
        val request = CreatePublicKeyCredentialRequest(requestJson = finalJson)

        val response = try {
            CredentialManager.create(context).createCredential(activity, request)
        } catch (cancel: CreateCredentialCancellationException) {
            throw PasskeyException.Cancelled(cancel)
        } catch (e: CreateCredentialException) {
            // e.g. "RP ID cannot be validated" when the domain's assetlinks.json
            // doesn't list this app's package + signing SHA-256.
            log.w(throwable = e) { "passkey create failed: type=${e.type} message=${e.errorMessage}" }
            throw PasskeyException.Unknown(e)
        }

        val result = response as? CreatePublicKeyCredentialResponse
            ?: throw PasskeyException.Unknown(IllegalStateException("unexpected create response"))

        return decoded {
            json.decodeFromString<RegistrationResponseJson>(result.registrationResponseJson).toAttestation()
        }
    }

    private fun applyAuthenticatorAttachment(
        requestJson: String,
        attachment: String?,
    ): String {
        if (attachment == null) return requestJson
        val root = try {
            json.parseToJsonElement(requestJson).jsonObject
        } catch (e: Exception) {
            throw PasskeyException.InvalidChallenge(e)
        }
        val selection = root["authenticatorSelection"]?.jsonObject
        val mergedSelection = buildJsonObject {
            selection?.forEach { (key, value) -> put(key, value) }
            put("authenticatorAttachment", attachment)
        }
        return buildJsonObject {
            root.forEach { (key, value) -> if (key != "authenticatorSelection") put(key, value) }
            put("authenticatorSelection", mergedSelection)
        }.toString()
    }

    private inline fun <T> decoded(decode: () -> T): T =
        try {
            decode()
        } catch (e: IllegalArgumentException) {
            // Also catches SerializationException, which extends it.
            throw PasskeyException.InvalidChallenge(e)
        }

    sealed class PasskeyException(
        cause: Throwable?,
    ) : Exception(cause) {
        class NotSupported(
            cause: Throwable? = null,
        ) : PasskeyException(cause)
        class InvalidChallenge(
            cause: Throwable? = null,
        ) : PasskeyException(cause)
        class NoCredential(
            cause: Throwable? = null,
        ) : PasskeyException(cause)

        // User dismissed the system sheet — a silent abort, not an error to surface.
        class Cancelled(
            cause: Throwable? = null,
        ) : PasskeyException(cause)
        class Unknown(
            cause: Throwable? = null,
        ) : PasskeyException(cause)
    }
}
