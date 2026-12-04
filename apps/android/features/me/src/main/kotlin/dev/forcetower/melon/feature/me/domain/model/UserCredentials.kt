package dev.forcetower.melon.feature.me.domain.model

data class UserCredentials(
    val username: String,
    // Null when nothing was entered on this device, as after a passkey sign-in.
    val password: String?,
)
