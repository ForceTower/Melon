package dev.forcetower.unes.webauthn

import dev.forcetower.melon.feature.auth.domain.model.PasskeyAssertion
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAttestation
import dev.forcetower.melon.feature.auth.domain.model.PasskeyChallenge
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.add
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put

// The decoders throw IllegalArgumentException when a response isn't the expected WebAuthn JSON.
private val JSON = Json { ignoreUnknownKeys = true }

internal fun encodeRequestJson(challenge: PasskeyChallenge): String =
    buildJsonObject {
        put("challenge", challenge.challenge)
        put("rpId", challenge.rpId)
        challenge.userVerification?.let { put("userVerification", it) }
        challenge.timeout?.let { put("timeout", it) }
        put(
            "allowCredentials",
            buildJsonArray {
                challenge.allowCredentials.forEach { allowed ->
                    addJsonObject {
                        put("type", allowed.type)
                        put("id", allowed.id)
                        put(
                            "transports",
                            buildJsonArray { allowed.transports.forEach { add(it) } },
                        )
                    }
                }
            },
        )
    }.toString()

internal fun decodeAttestation(responseJson: String): PasskeyAttestation {
    val parsed = JSON.parseToJsonElement(responseJson).jsonObject
    val response = requireNotNull(parsed["response"]) { "missing response" }.jsonObject
    return PasskeyAttestation(
        id = parsed.requireString("id"),
        rawId = parsed.requireString("rawId"),
        authenticatorAttachment = parsed["authenticatorAttachment"]?.optionalString(),
        clientDataJSON = response.requireString("clientDataJSON"),
        attestationObject = response.requireString("attestationObject"),
    )
}

internal fun decodeAssertion(responseJson: String): PasskeyAssertion {
    val parsed = JSON.parseToJsonElement(responseJson).jsonObject
    val response = requireNotNull(parsed["response"]) { "missing response" }.jsonObject
    return PasskeyAssertion(
        id = parsed.requireString("id"),
        rawId = parsed.requireString("rawId"),
        authenticatorAttachment = parsed["authenticatorAttachment"]?.optionalString(),
        clientDataJSON = response.requireString("clientDataJSON"),
        authenticatorData = response.requireString("authenticatorData"),
        signature = response.requireString("signature"),
        userHandle = response["userHandle"]?.optionalString(),
    )
}

private fun JsonObject.requireString(key: String): String =
    requireNotNull(get(key)?.optionalString()) { "missing $key" }

private fun JsonElement.optionalString(): String? =
    when (this) {
        is JsonNull -> null
        is JsonPrimitive -> content
        else -> null
    }
