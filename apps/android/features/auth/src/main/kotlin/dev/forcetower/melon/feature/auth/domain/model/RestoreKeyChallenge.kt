package dev.forcetower.melon.feature.auth.domain.model

data class RestoreKeyChallenge(
    val sessionId: String,
    val requestJson: String,
)
