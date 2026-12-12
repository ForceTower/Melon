package dev.forcetower.melon.feature.auth.domain.model

import dev.forcetower.melon.core.session.domain.model.User

data class CompanionSessionGrant(
    val accessToken: String,
    val refreshToken: String,
    val user: User,
)

enum class CompanionSessionError {
    NotSignedIn,

    // The refresh token is not the live session's any more.
    Rejected,
    RateLimited,
    NoConnection,
    Unexpected,
}
