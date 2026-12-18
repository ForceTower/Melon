package dev.forcetower.melon.feature.assistants

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.assistants.data.network.ConnectRequestsService
import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequest
import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequestError
import dev.forcetower.melon.feature.assistants.domain.model.OptionalScope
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
import java.io.IOException
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.time.Instant
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

// Decodes the shared synthetic `contracts/v1/connect-requests.json` through the
// real service and checks the bodies it sends against the same example.
internal class ConnectRequestsContractTest {
    private val json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
    }

    private val fixture: Map<String, JsonElement> by lazy {
        assertNotNull(javaClass.getResourceAsStream("/v1/connect-requests.json")).bufferedReader().use {
            json.parseToJsonElement(it.readText()).jsonObject
        }
    }

    @Test
    fun claimSendsTheCodeInTheBodyAndDecodesTheSharedRequest() =
        runTest {
            val requests = mutableListOf<HttpRequestData>()
            val service = service { request ->
                requests += request
                envelope(fixture.getValue("claim").toString())
            }
            val code = fixture.getValue("claimBody").jsonObject.getValue("code").jsonPrimitive.content

            val claimed = assertIs<Outcome.Ok<ConnectRequest>>(service.claim(code)).value

            val request = requests.single()
            assertEquals(HttpMethod.Post, request.method)
            assertEquals("/api/connect-requests/claim", request.url.encodedPath)
            assertEquals(fixture.getValue("claimBody"), request.jsonBody())
            assertEquals("6d2f8a41-3c7e-4b9a-a1d5-0e8c7f2b4a96", claimed.id)
            assertEquals("Claude", claimed.clientName)
            assertEquals("claude.ai", claimed.redirectHost)
            assertEquals(OptionalScope.entries, claimed.offeredScopes)
            assertEquals("Chrome", claimed.browser)
            assertEquals("macOS", claimed.os)
            assertEquals("Feira de Santana", claimed.city)
            assertEquals(Instant.parse("2026-10-02T13:05:00.000Z"), claimed.expiresAt)
        }

    @Test
    fun aRequestWithoutDeviceOrCityAndWithAnUnknownScopeStillDecodes() =
        runTest {
            val service = service {
                envelope(
                    """{"id":"r","client":{"name":"Exemplo","redirectHost":"example.invalid"},""" +
                        """"scopes":["student:read","grades:write","profile:write"],"city":null,""" +
                        """"expiresAt":"2026-10-02T13:05:00Z","extra":1}""",
                )
            }

            val claimed = assertIs<Outcome.Ok<ConnectRequest>>(service.claim("code")).value

            assertEquals(listOf(OptionalScope.Profile), claimed.offeredScopes)
            assertNull(claimed.browser)
            assertNull(claimed.os)
            assertNull(claimed.city)
        }

    @Test
    fun claimTellsExpiredTakenAndThrottledApart() =
        runTest {
            var status = HttpStatusCode.NotFound
            val service = service { respond("""{"ok":false,"data":null}""", status, jsonHeaders) }

            assertEquals(Outcome.Err(ConnectRequestError.Expired), service.claim("code"))
            status = HttpStatusCode.Conflict
            assertEquals(Outcome.Err(ConnectRequestError.ClaimedByAnother), service.claim("code"))
            status = HttpStatusCode.TooManyRequests
            assertEquals(Outcome.Err(ConnectRequestError.RateLimited), service.claim("code"))
        }

    @Test
    fun aFailedOrUndecodableClaimIsAConnectionError() =
        runTest {
            val unavailable = service { respond("", HttpStatusCode.ServiceUnavailable) }
            val refused = service { envelope("null", ok = false) }
            val malformed = service {
                envelope("""{"id":"r","client":{"name":"x","redirectHost":"y"},"expiresAt":"logo"}""")
            }
            val offline = service { throw IOException("offline") }

            for (service in listOf(unavailable, refused, malformed, offline)) {
                assertEquals(Outcome.Err(ConnectRequestError.Connection), service.claim("code"))
            }
        }

    @Test
    fun approveAlwaysSendsReadPlusTheChosenScopes() =
        runTest {
            val requests = mutableListOf<HttpRequestData>()
            val service = service { request ->
                requests += request
                envelope("null")
            }

            val outcome = service.approve("6d2f8a41-3c7e-4b9a-a1d5-0e8c7f2b4a96", setOf(OptionalScope.Personal))

            assertEquals(Outcome.Ok(Unit), outcome)
            val request = requests.single()
            assertEquals(HttpMethod.Post, request.method)
            assertEquals(
                "/api/connect-requests/6d2f8a41-3c7e-4b9a-a1d5-0e8c7f2b4a96/approve",
                request.url.encodedPath,
            )
            assertEquals(fixture.getValue("approveBody"), request.jsonBody())
        }

    @Test
    fun approveSendsScopesInOneOrderWhateverTheSetOrder() =
        runTest {
            val requests = mutableListOf<HttpRequestData>()
            val service = service { request ->
                requests += request
                envelope("null")
            }

            service.approve("r", linkedSetOf(OptionalScope.Personal, OptionalScope.Materials))

            assertEquals(
                json.parseToJsonElement("""{"scopes":["student:read","materials:write","personal:write"]}"""),
                requests.single().jsonBody(),
            )
        }

    @Test
    fun denyPostsToThatRequestAndAnExpiredOneIsReported() =
        runTest {
            val requests = mutableListOf<HttpRequestData>()
            var status = HttpStatusCode.OK
            val service = service { request ->
                requests += request
                respond("""{"ok":${status == HttpStatusCode.OK},"data":null}""", status, jsonHeaders)
            }

            assertEquals(Outcome.Ok(Unit), service.deny("r"))
            assertEquals(HttpMethod.Post, requests.single().method)
            assertEquals("/api/connect-requests/r/deny", requests.single().url.encodedPath)

            status = HttpStatusCode.NotFound
            assertEquals(Outcome.Err(ConnectRequestError.Expired), service.deny("r"))
            assertEquals(Outcome.Err(ConnectRequestError.Expired), service.approve("r", emptySet()))
        }

    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")

    private fun HttpRequestData.jsonBody(): JsonElement = json.parseToJsonElement((body as TextContent).text)

    private fun MockRequestHandleScope.envelope(
        data: String,
        ok: Boolean = true,
    ): HttpResponseData = respond("""{"ok":$ok,"data":$data}""", headers = jsonHeaders)

    private fun service(
        handler: suspend MockRequestHandleScope.(HttpRequestData) -> HttpResponseData,
    ): ConnectRequestsService {
        val client = HttpClient(MockEngine(handler)) {
            install(ContentNegotiation) { json(json) }
        }
        return ConnectRequestsService(client)
    }
}
