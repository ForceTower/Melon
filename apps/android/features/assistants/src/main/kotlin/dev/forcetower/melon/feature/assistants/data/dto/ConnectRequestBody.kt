package dev.forcetower.melon.feature.assistants.data.dto

import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequest
import dev.forcetower.melon.feature.assistants.domain.model.OptionalScope
import kotlin.time.Instant
import kotlinx.serialization.Serializable

@Serializable
internal data class ClaimConnectRequestBody(
    val code: String,
)

@Serializable
internal data class ApproveConnectRequestBody(
    val scopes: List<String>,
)

@Serializable
internal data class ConnectRequestBody(
    val id: String,
    val client: ConnectClientBody,
    val scopes: List<String> = emptyList(),
    val device: ConnectDeviceBody? = null,
    val city: String? = null,
    val expiresAt: String,
) {
    fun toDomain(): ConnectRequest =
        ConnectRequest(
            id = id,
            clientName = client.name,
            redirectHost = client.redirectHost,
            // A scope this build can't describe to the student is never offered.
            offeredScopes = OptionalScope.entries.filter { it.wire in scopes },
            browser = device?.browser,
            os = device?.os,
            city = city,
            expiresAt = Instant.parse(expiresAt),
        )
}

@Serializable
internal data class ConnectClientBody(
    val name: String,
    val redirectHost: String,
)

@Serializable
internal data class ConnectDeviceBody(
    val browser: String? = null,
    val os: String? = null,
)
