package dev.forcetower.melon.feature.auth.domain.model

data class PasskeyChallenge(
    val sessionId: String,
    val challenge: String,
    val rpId: String,
    val userVerification: String?,
    val timeout: Long?,
    val allowCredentials: List<PasskeyAllowedCredential>,
)

data class PasskeyAllowedCredential(
    val id: String,
    val type: String,
    val transports: List<String>,
)

/** All binary fields are base64url-encoded by the platform layer. */
data class PasskeyAssertion(
    val id: String,
    val rawId: String,
    val authenticatorAttachment: String?,
    val clientDataJSON: String,
    val authenticatorData: String,
    val signature: String,
    val userHandle: String?,
)
