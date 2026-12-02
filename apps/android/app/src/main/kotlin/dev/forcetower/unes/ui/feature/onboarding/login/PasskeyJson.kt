package dev.forcetower.unes.ui.feature.onboarding.login

import dev.forcetower.melon.feature.auth.domain.model.PasskeyAssertion
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAttestation
import dev.forcetower.melon.feature.auth.domain.model.PasskeyChallenge
import kotlinx.serialization.Serializable

// Encoding omits a value equal to its default, so only optional fields may have one.
@Serializable
internal data class PublicKeyCredentialRequestOptionsJson(
    val challenge: String,
    val rpId: String,
    val userVerification: String? = null,
    val timeout: Long? = null,
    val allowCredentials: List<PublicKeyCredentialDescriptorJson>,
)

@Serializable
internal data class PublicKeyCredentialDescriptorJson(
    val type: String,
    val id: String,
    val transports: List<String>,
)

@Serializable
internal data class RegistrationResponseJson(
    val id: String,
    val rawId: String,
    val authenticatorAttachment: String? = null,
    val response: AuthenticatorAttestationResponseJson,
)

@Serializable
internal data class AuthenticatorAttestationResponseJson(
    val clientDataJSON: String,
    val attestationObject: String,
)

@Serializable
internal data class AuthenticationResponseJson(
    val id: String,
    val rawId: String,
    val authenticatorAttachment: String? = null,
    val response: AuthenticatorAssertionResponseJson,
)

@Serializable
internal data class AuthenticatorAssertionResponseJson(
    val clientDataJSON: String,
    val authenticatorData: String,
    val signature: String,
    val userHandle: String? = null,
)

internal fun PasskeyChallenge.toRequestOptionsJson(): PublicKeyCredentialRequestOptionsJson =
    PublicKeyCredentialRequestOptionsJson(
        challenge = challenge,
        rpId = rpId,
        userVerification = userVerification,
        timeout = timeout,
        allowCredentials = allowCredentials.map {
            PublicKeyCredentialDescriptorJson(type = it.type, id = it.id, transports = it.transports)
        },
    )

internal fun RegistrationResponseJson.toAttestation(): PasskeyAttestation =
    PasskeyAttestation(
        id = id,
        rawId = rawId,
        authenticatorAttachment = authenticatorAttachment,
        clientDataJSON = response.clientDataJSON,
        attestationObject = response.attestationObject,
    )

internal fun AuthenticationResponseJson.toAssertion(): PasskeyAssertion =
    PasskeyAssertion(
        id = id,
        rawId = rawId,
        authenticatorAttachment = authenticatorAttachment,
        clientDataJSON = response.clientDataJSON,
        authenticatorData = response.authenticatorData,
        signature = response.signature,
        userHandle = response.userHandle,
    )
