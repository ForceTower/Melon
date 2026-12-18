package dev.forcetower.melon.feature.assistants.domain.model

import kotlin.time.Instant

enum class ConnectRequestError { Expired, ClaimedByAnother, RateLimited, Connection }

enum class OptionalScope(
    val wire: String,
) {
    Materials("materials:write"),
    Profile("profile:write"),
    Personal("personal:write"),
}

data class ConnectRequest(
    val id: String,
    val clientName: String,
    val redirectHost: String,
    val offeredScopes: List<OptionalScope>,
    val browser: String?,
    val os: String?,
    val city: String?,
    val expiresAt: Instant,
)
