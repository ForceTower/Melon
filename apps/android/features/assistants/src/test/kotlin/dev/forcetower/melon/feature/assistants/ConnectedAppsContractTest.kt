package dev.forcetower.melon.feature.assistants

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.assistants.data.network.ConnectedAppsService
import dev.forcetower.melon.feature.assistants.domain.model.ConnectedApp
import dev.forcetower.melon.feature.assistants.domain.model.ConnectedAppsError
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

// Decodes the shared synthetic `contracts/v1/connected-apps.json` through the
// real service, so a wire change fails here before it empties the list on a phone.
internal class ConnectedAppsContractTest {
    private val json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
    }

    private val fixture: Map<String, JsonElement> by lazy {
        assertNotNull(javaClass.getResourceAsStream("/v1/connected-apps.json")).bufferedReader().use {
            json.parseToJsonElement(it.readText()).jsonObject
        }
    }

    @Test
    fun sharedSyntheticContractDecodesEveryConnection() =
        runTest {
            val requests = mutableListOf<HttpRequestData>()
            val service = service { request ->
                requests += request
                envelope(fixture.getValue("list").toString())
            }

            val apps = assertIs<Outcome.Ok<List<ConnectedApp>>>(service.list()).value

            assertEquals(HttpMethod.Get, requests.single().method)
            assertEquals("/api/connected-apps", requests.single().url.encodedPath)
            assertEquals(listOf("Claude", "ChatGPT", "Google"), apps.map { it.name })
            assertEquals("0b8f6c1e-2a4d-4e7b-9c1a-5d3e7f9a1b2c", apps[0].id)
            assertEquals(Instant.parse("2026-10-01T19:51:33.965Z"), apps[0].connectedAt)
            assertEquals(Instant.parse("2026-10-02T11:02:10.000Z"), apps[0].lastRefreshedAt)
            assertEquals(
                listOf("student:read", "materials:write", "profile:write", "personal:write"),
                apps[0].scopes,
            )
            assertNull(apps[2].lastRefreshedAt)
            assertEquals(listOf(3, 0, 0), apps.map { it.permissionCount })
        }

    @Test
    fun anOlderServerWithoutScopesAndWithExtraFieldsStillDecodes() =
        runTest {
            val service = service {
                envelope(
                    """{"apps":[{"id":"a","name":"Exemplo","connectedAt":"2026-10-01T12:00:00Z","clientId":"x"}]}""",
                )
            }

            val app = assertIs<Outcome.Ok<List<ConnectedApp>>>(service.list()).value.single()

            assertEquals(emptyList(), app.scopes)
            assertEquals(0, app.permissionCount)
            assertNull(app.lastRefreshedAt)
        }

    @Test
    fun aScopeThisBuildDoesNotKnowStillCountsAsAPermission() =
        runTest {
            val service = service {
                envelope(
                    """{"apps":[{"id":"a","name":"Exemplo","connectedAt":"2026-10-01T12:00:00Z",""" +
                        """"scopes":["student:read","grades:write"]}]}""",
                )
            }

            val app = assertIs<Outcome.Ok<List<ConnectedApp>>>(service.list()).value.single()

            assertEquals(1, app.permissionCount)
        }

    @Test
    fun aFailedOrUndecodableListIsAConnectionError() =
        runTest {
            val unavailable = service { respond("", HttpStatusCode.ServiceUnavailable) }
            val refused = service { envelope("null", ok = false) }
            val malformed = service { envelope("""{"apps":[{"id":"a","name":"Exemplo","connectedAt":"ontem"}]}""") }
            val offline = service { throw IOException("offline") }

            for (service in listOf(unavailable, refused, malformed, offline)) {
                assertEquals(Outcome.Err(ConnectedAppsError.Connection), service.list())
            }
        }

    @Test
    fun disconnectDeletesThatConnectionAndTellsAMissingOneApart() =
        runTest {
            val requests = mutableListOf<HttpRequestData>()
            var status = HttpStatusCode.OK
            val service = service { request ->
                requests += request
                respond("""{"ok":${status == HttpStatusCode.OK},"data":null}""", status, jsonHeaders)
            }

            assertEquals(Outcome.Ok(Unit), service.disconnect("0b8f6c1e-2a4d-4e7b-9c1a-5d3e7f9a1b2c"))
            assertEquals(HttpMethod.Delete, requests.single().method)
            assertEquals(
                "/api/connected-apps/0b8f6c1e-2a4d-4e7b-9c1a-5d3e7f9a1b2c",
                requests.single().url.encodedPath,
            )

            status = HttpStatusCode.NotFound
            assertEquals(Outcome.Err(ConnectedAppsError.NotFound), service.disconnect("gone"))

            status = HttpStatusCode.ServiceUnavailable
            assertEquals(Outcome.Err(ConnectedAppsError.Connection), service.disconnect("a"))
        }

    @Test
    fun aDisconnectThatNeverReachesTheServerIsAConnectionError() =
        runTest {
            val service = service { throw IOException("offline") }

            assertEquals(Outcome.Err(ConnectedAppsError.Connection), service.disconnect("a"))
        }

    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")

    private fun MockRequestHandleScope.envelope(
        data: String,
        ok: Boolean = true,
    ): HttpResponseData = respond("""{"ok":$ok,"data":$data}""", headers = jsonHeaders)

    private fun service(
        handler: suspend MockRequestHandleScope.(HttpRequestData) -> HttpResponseData,
    ): ConnectedAppsService {
        val client = HttpClient(MockEngine(handler)) {
            install(ContentNegotiation) { json(json) }
        }
        return ConnectedAppsService(client)
    }
}
