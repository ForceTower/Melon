package dev.forcetower.melon.feature.auth

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.apiJson
import dev.forcetower.melon.core.session.domain.model.User
import dev.forcetower.melon.feature.auth.data.network.AuthService
import dev.forcetower.melon.feature.auth.data.repository.AuthRepositoryImpl
import dev.forcetower.melon.feature.auth.domain.model.CompanionSessionError
import dev.forcetower.melon.feature.auth.domain.model.CompanionSessionGrant
import dev.forcetower.melon.feature.auth.domain.usecase.MintCompanionSessionUseCase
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
import kotlinx.coroutines.test.runTest

internal class CompanionSessionTest {
    private val phoneUser = User("user-1", "Alice", null)

    @Test
    fun mint_sends_the_stored_refresh_token_and_leaves_the_phone_session_alone() =
        runTest {
            val sessionStore = signedInStore()
            val requests = mutableListOf<HttpRequestData>()
            val useCase = buildUseCase(sessionStore) { request ->
                requests += request
                jsonResponse(companionOk(), HttpStatusCode.OK)
            }

            val result = useCase("watch-machine")

            assertEquals(
                Outcome.Ok(CompanionSessionGrant("watch-access", "watch-refresh", phoneUser)),
                result,
            )
            val request = requests.single()
            assertEquals(HttpMethod.Post, request.method)
            assertEquals("/api/auth/companion-session", request.url.encodedPath)
            assertEquals(
                """{"refreshToken":"phone-refresh","machineId":"watch-machine"}""",
                (request.body as TextContent).text,
            )
            assertEquals(STORED_ACCESS_TOKEN, sessionStore.lastAccessToken)
            assertEquals("phone-refresh", sessionStore.lastRefreshToken)
        }

    @Test
    fun mint_is_skipped_while_signed_out() =
        runTest {
            var calls = 0
            val useCase = buildUseCase(RecordingSessionStore()) {
                calls += 1
                jsonResponse(companionOk(), HttpStatusCode.OK)
            }

            assertEquals(Outcome.Err(CompanionSessionError.NotSignedIn), useCase("watch-machine"))
            assertEquals(0, calls)
        }

    @Test
    fun mint_is_replayed_with_the_refresh_token_a_rotation_left_behind() =
        runTest {
            val sessionStore = signedInStore()
            val bodies = mutableListOf<String>()
            val useCase = buildUseCase(sessionStore) { request ->
                bodies += (request.body as TextContent).text
                if (bodies.size == 1) {
                    // What the auth interceptor does when the access token had expired.
                    sessionStore.lastRefreshToken = "rotated-refresh"
                    jsonResponse(FORBIDDEN, HttpStatusCode.Forbidden)
                } else {
                    jsonResponse(companionOk(), HttpStatusCode.OK)
                }
            }

            val result = useCase(null)

            assertEquals(
                Outcome.Ok(CompanionSessionGrant("watch-access", "watch-refresh", phoneUser)),
                result,
            )
            assertEquals(
                listOf(
                    """{"refreshToken":"phone-refresh"}""",
                    """{"refreshToken":"rotated-refresh"}""",
                ),
                bodies,
            )
        }

    @Test
    fun mint_maps_a_refused_refresh_token_and_the_hourly_limit() =
        runTest {
            val refused = buildUseCase(signedInStore()) { jsonResponse(FORBIDDEN, HttpStatusCode.Forbidden) }
            val limited = buildUseCase(signedInStore()) { jsonResponse(FORBIDDEN, HttpStatusCode.TooManyRequests) }

            assertEquals(Outcome.Err(CompanionSessionError.Rejected), refused("watch-machine"))
            assertEquals(Outcome.Err(CompanionSessionError.RateLimited), limited("watch-machine"))
        }

    private fun signedInStore() =
        RecordingSessionStore(storedUser = phoneUser).apply { lastRefreshToken = "phone-refresh" }

    private fun companionOk(): String =
        """
        {
          "ok": true,
          "data": {
            "accessToken": "watch-access",
            "refreshToken": "watch-refresh",
            "user": { "id": "user-1", "name": "Alice", "imageUrl": null }
          }
        }
        """.trimIndent()

    private fun buildUseCase(
        sessionStore: RecordingSessionStore,
        handler: suspend MockRequestHandleScope.(HttpRequestData) -> HttpResponseData,
    ): MintCompanionSessionUseCase {
        val json = apiJson()
        val client = HttpClient(MockEngine(handler)) {
            expectSuccess = false
            install(ContentNegotiation) { json(json) }
        }
        return MintCompanionSessionUseCase(AuthRepositoryImpl(AuthService(client), sessionStore, json, Logger))
    }

    private fun MockRequestHandleScope.jsonResponse(
        body: String,
        status: HttpStatusCode,
    ): HttpResponseData =
        respond(
            content = ByteReadChannel(body),
            status = status,
            headers = headersOf(HttpHeaders.ContentType, "application/json"),
        )
}

private const val FORBIDDEN = """{"ok":false,"message":"Forbidden","data":null,"error":null}"""
