package dev.forcetower.melon.core.session.domain.model

data class UserCredentials(
    val username: String,
    val password: String,
    // ISO-8601 timestamp of the most recent successful login that wrote the row.
    val updatedAt: String,
)
