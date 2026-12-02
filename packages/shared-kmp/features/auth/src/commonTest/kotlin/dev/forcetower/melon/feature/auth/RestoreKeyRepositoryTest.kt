package dev.forcetower.melon.feature.auth

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.NetworkGraph
import dev.forcetower.melon.feature.auth.data.network.RestoreKeyService
import dev.forcetower.melon.feature.auth.data.repository.RestoreKeyRepositoryImpl
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyRegistrationOptions
import dev.forcetower.melon.feature.auth.domain.usecase.DeactivateRestoreKeyUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.GetRestoreKeyRegistrationOptionsUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.RegisterRestoreKeyUseCase
import io.ktor.client.HttpClient
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.MockRequestHandleScope
import io.ktor.client.engine.mock.respond
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.HttpRequestData
import io.ktor.client.request.HttpResponseData
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.http.content.TextContent
import io.ktor.http.headersOf
import io.ktor.serialization.kotlinx.json.json
import io.ktor.utils.io.ByteReadChannel
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json

internal class RestoreKeyRepositoryTest {
    @Test
    fun registrationOptionsPassTheCreationOptionsThroughVerbatim() =
        runTest {
            val creationOptions =
                """
                {
                  "challenge": "restore-challenge",
                  "rp": { "id": "restore.example.invalid", "name": "Melon" },
                  "user": { "id": "user-handle", "name": "synthetic", "displayName": "Synthetic" },
                  "pubKeyCredParams": [{ "type": "public-key", "alg": -7 }],
                  "excludeCredentials": [],
                  "authenticatorSelection": { "residentKey": "required", "userVerification": "discouraged" }
                }
                """.trimIndent()
            val repository = repository { request ->
                assertEquals(HttpMethod.Post, request.method)
                assertEquals("/api/restore-key/register/options", request.url.encodedPath)
                jsonResponse("""{"ok":true,"data":$creationOptions}""")
            }

            val result = GetRestoreKeyRegistrationOptionsUseCase(repository)()

            val options = assertIs<Outcome.Ok<PasskeyRegistrationOptions>>(result).value
            assertEquals(Json.parseToJsonElement(creationOptions), Json.parseToJsonElement(options.requestJson))
        }

    @Test
    fun registrationForwardsThePlatformResponseVerbatim() =
        runTest {
            var body: String? = null
            val repository = repository { request ->
                assertEquals(HttpMethod.Post, request.method)
                assertEquals("/api/restore-key/register/verify", request.url.encodedPath)
                body = assertIs<TextContent>(request.body).text
                jsonResponse("""{"ok":true,"data":null}""")
            }

            val result = RegisterRestoreKeyUseCase(repository)(REGISTRATION_RESPONSE)

            assertEquals(Outcome.Ok(Unit), result)
            assertEquals(
                Json.parseToJsonElement("""{ "response": $REGISTRATION_RESPONSE }"""),
                Json.parseToJsonElement(body!!),
            )
        }

    @Test
    fun aRejectedRegistrationIsAFailure() =
        runTest {
            val repository = repository {
                jsonResponse("""{"ok":false,"message":"Verification failed"}""", HttpStatusCode.BadRequest)
            }

            assertEquals(
                Outcome.Err(PasskeyError.Unexpected),
                RegisterRestoreKeyUseCase(repository)(REGISTRATION_RESPONSE),
            )
        }

    @Test
    fun aPlatformResponseThatIsNotAJsonObjectIsNeverSent() =
        runTest {
            val repository = repository { request -> error("unexpected ${request.url.encodedPath}") }

            assertEquals(Outcome.Err(PasskeyError.Unexpected), RegisterRestoreKeyUseCase(repository)("not json"))
        }

    @Test
    fun deactivationDeletesTheSessionsRestoreKeys() =
        runTest {
            val repository = repository { request ->
                assertEquals(HttpMethod.Delete, request.method)
                assertEquals("/api/restore-key", request.url.encodedPath)
                jsonResponse("""{"ok":true,"data":null}""")
            }

            assertEquals(Outcome.Ok(Unit), DeactivateRestoreKeyUseCase(repository)())
        }

    @Test
    fun aServerFailureKeepsItsExplanation() =
        runTest {
            val repository = repository {
                jsonResponse(
                    """{"ok":false,"message":"Synthetic outage","data":null}""",
                    HttpStatusCode.ServiceUnavailable,
                )
            }

            assertEquals(
                Outcome.Err(PasskeyError.Server("Synthetic outage")),
                DeactivateRestoreKeyUseCase(repository)(),
            )
        }

    private fun repository(
        handler: suspend MockRequestHandleScope.(HttpRequestData) -> HttpResponseData,
    ): RestoreKeyRepositoryImpl {
        val json = NetworkGraph.json()
        val client = HttpClient(MockEngine(handler)) {
            expectSuccess = false
            install(ContentNegotiation) { json(json) }
        }
        return RestoreKeyRepositoryImpl(RestoreKeyService(client), json, Logger)
    }

    private fun MockRequestHandleScope.jsonResponse(
        body: String,
        status: HttpStatusCode = HttpStatusCode.OK,
    ): HttpResponseData =
        respond(
            content = ByteReadChannel(body),
            status = status,
            headers = headersOf(HttpHeaders.ContentType, "application/json"),
        )
}

// Shaped like `CreateRestoreCredentialResponse.responseJson`.
private val REGISTRATION_RESPONSE =
    """
    {
      "id": "restore-key-id",
      "rawId": "restore-key-id",
      "type": "public-key",
      "authenticatorAttachment": "platform",
      "response": {
        "clientDataJSON": "client-data",
        "attestationObject": "attestation-object",
        "authenticatorData": "authenticator-data",
        "transports": ["internal"],
        "publicKey": "public-key",
        "publicKeyAlgorithm": -7
      },
      "clientExtensionResults": { "credProps": { "rk": true } }
    }
    """.trimIndent()
