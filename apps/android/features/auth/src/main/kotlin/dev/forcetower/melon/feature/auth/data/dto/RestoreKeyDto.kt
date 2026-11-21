package dev.forcetower.melon.feature.auth.data.dto

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

// Standard WebAuthn JSON, relayed between Credential Manager and the server untouched.
@Serializable
internal data class RestoreKeyAuthOptionsResponse(
    val options: JsonObject,
    val sessionId: String,
)

@Serializable
internal data class RestoreKeyRegisterVerifyRequest(
    val response: JsonObject,
)

@Serializable
internal data class RestoreKeyAuthVerifyRequest(
    val sessionId: String,
    val response: JsonObject,
)
