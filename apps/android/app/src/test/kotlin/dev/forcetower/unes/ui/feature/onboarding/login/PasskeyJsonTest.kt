package dev.forcetower.unes.ui.feature.onboarding.login

import dev.forcetower.melon.core.network.NetworkGraph
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAllowedCredential
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAssertion
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAttestation
import dev.forcetower.melon.feature.auth.domain.model.PasskeyChallenge
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlinx.serialization.json.Json

internal class PasskeyJsonTest {
    private val json = NetworkGraph.json()

    @Test
    fun aRegistrationResponseDecodesToTheAttestation() {
        val attestation = json.decodeFromString<RegistrationResponseJson>(REGISTRATION_RESPONSE).toAttestation()

        assertEquals(
            PasskeyAttestation(
                id = "credential-id",
                rawId = "credential-raw-id",
                authenticatorAttachment = "platform",
                clientDataJSON = "client-data",
                attestationObject = "attestation-object",
            ),
            attestation,
        )
    }

    @Test
    fun anAuthenticationResponseDecodesToTheAssertion() {
        val assertion = json.decodeFromString<AuthenticationResponseJson>(AUTHENTICATION_RESPONSE).toAssertion()

        assertEquals(
            PasskeyAssertion(
                id = "credential-id",
                rawId = "credential-raw-id",
                authenticatorAttachment = "cross-platform",
                clientDataJSON = "client-data",
                authenticatorData = "authenticator-data",
                signature = "signature",
                userHandle = null,
            ),
            assertion,
        )
    }

    @Test
    fun aResponseWithoutTheAuthenticatorPayloadIsRejected() {
        assertFailsWith<IllegalArgumentException> {
            json.decodeFromString<AuthenticationResponseJson>("""{"id":"credential-id","rawId":"credential-raw-id"}""")
        }
    }

    @Test
    fun requestOptionsKeepTheDescriptorTypeAndOmitUnsetOptionals() {
        val challenge = challenge(
            userVerification = null,
            timeout = null,
            allowCredentials = listOf(
                PasskeyAllowedCredential(id = "credential-id", type = "public-key", transports = listOf("internal")),
            ),
        )

        val encoded = json.encodeToString(challenge.toRequestOptionsJson())

        assertEquals(
            Json.parseToJsonElement(
                """
                {
                  "challenge": "challenge",
                  "rpId": "passkey.example.invalid",
                  "allowCredentials": [{ "type": "public-key", "id": "credential-id", "transports": ["internal"] }]
                }
                """.trimIndent(),
            ),
            Json.parseToJsonElement(encoded),
        )
    }

    @Test
    fun requestOptionsCarryTheOptionalsTheServerSetAndAnEmptyAllowList() {
        val challenge = challenge(userVerification = "preferred", timeout = 60_000, allowCredentials = emptyList())

        val encoded = json.encodeToString(challenge.toRequestOptionsJson())

        assertEquals(
            Json.parseToJsonElement(
                """
                {
                  "challenge": "challenge",
                  "rpId": "passkey.example.invalid",
                  "userVerification": "preferred",
                  "timeout": 60000,
                  "allowCredentials": []
                }
                """.trimIndent(),
            ),
            Json.parseToJsonElement(encoded),
        )
    }

    private fun challenge(
        userVerification: String?,
        timeout: Long?,
        allowCredentials: List<PasskeyAllowedCredential>,
    ) = PasskeyChallenge(
        sessionId = "session-id",
        challenge = "challenge",
        rpId = "passkey.example.invalid",
        userVerification = userVerification,
        timeout = timeout,
        allowCredentials = allowCredentials,
    )
}

// Shaped like `CreatePublicKeyCredentialResponse.registrationResponseJson`.
private val REGISTRATION_RESPONSE =
    """
    {
      "id": "credential-id",
      "rawId": "credential-raw-id",
      "type": "public-key",
      "authenticatorAttachment": "platform",
      "response": {
        "clientDataJSON": "client-data",
        "attestationObject": "attestation-object",
        "authenticatorData": "authenticator-data",
        "transports": ["internal", "hybrid"],
        "publicKey": "public-key",
        "publicKeyAlgorithm": -7
      },
      "clientExtensionResults": { "credProps": { "rk": true } }
    }
    """.trimIndent()

// Shaped like `PublicKeyCredential.authenticationResponseJson`.
private val AUTHENTICATION_RESPONSE =
    """
    {
      "id": "credential-id",
      "rawId": "credential-raw-id",
      "type": "public-key",
      "authenticatorAttachment": "cross-platform",
      "response": {
        "clientDataJSON": "client-data",
        "authenticatorData": "authenticator-data",
        "signature": "signature",
        "userHandle": null
      },
      "clientExtensionResults": {}
    }
    """.trimIndent()
