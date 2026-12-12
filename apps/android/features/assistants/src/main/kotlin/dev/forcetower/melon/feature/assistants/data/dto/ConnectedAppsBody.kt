package dev.forcetower.melon.feature.assistants.data.dto

import dev.forcetower.melon.feature.assistants.domain.model.ConnectedApp
import kotlin.time.Instant
import kotlinx.serialization.Serializable

@Serializable
internal data class ConnectedAppsBody(
    val apps: List<ConnectedAppBody> = emptyList(),
) {
    fun toDomain(): List<ConnectedApp> = apps.map { it.toDomain() }
}

@Serializable
internal data class ConnectedAppBody(
    val id: String,
    val name: String,
    val connectedAt: String,
    val lastRefreshedAt: String? = null,
    // Servers from before permissions existed send no scopes.
    val scopes: List<String> = emptyList(),
) {
    fun toDomain(): ConnectedApp =
        ConnectedApp(
            id = id,
            name = name,
            connectedAt = Instant.parse(connectedAt),
            lastRefreshedAt = lastRefreshedAt?.let(Instant::parse),
            scopes = scopes,
        )
}
