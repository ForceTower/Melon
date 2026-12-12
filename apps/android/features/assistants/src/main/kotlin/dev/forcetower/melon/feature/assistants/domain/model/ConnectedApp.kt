package dev.forcetower.melon.feature.assistants.domain.model

import kotlin.time.Instant

enum class ConnectedAppsError { Connection, NotFound }

data class ConnectedApp(
    val id: String,
    val name: String,
    val connectedAt: Instant,
    val lastRefreshedAt: Instant?,
    val scopes: List<String>,
) {
    // Reading is implied by being connected; a scope this build doesn't know still counts.
    val permissionCount: Int get() = scopes.distinct().count { it != READ_SCOPE }

    private companion object {
        const val READ_SCOPE = "student:read"
    }
}
