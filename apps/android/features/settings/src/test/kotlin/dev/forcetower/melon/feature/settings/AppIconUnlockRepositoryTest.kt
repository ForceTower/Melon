package dev.forcetower.melon.feature.settings

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.apiJson
import dev.forcetower.melon.core.storage.AppIconUnlockState
import dev.forcetower.melon.feature.settings.data.network.SettingsApi
import dev.forcetower.melon.feature.settings.data.repository.AppIconUnlockRepositoryImpl
import dev.forcetower.melon.feature.settings.domain.model.AppIconUnlocks
import dev.forcetower.melon.feature.settings.domain.repository.SettingsError
import io.ktor.client.HttpClient
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.MockRequestHandleScope
import io.ktor.client.engine.mock.respond
import io.ktor.client.engine.mock.toByteArray
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.client.request.HttpRequestData
import io.ktor.client.request.HttpResponseData
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import io.ktor.serialization.kotlinx.json.json
import java.io.IOException
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking

// An unlock is a discovery the user made: nothing the server answers, or fails to, may take it back.
internal class AppIconUnlockRepositoryTest {

    @Test
    fun aNewUnlockIsReportedOnceAndWaitsToBeAnnouncedAndSynced() =
        unlockTest(respond = { error("Unexpected request ${it.url}") }) { store, repository, _ ->
            assertEquals(setOf("NowShip"), repository.unlock(setOf("NowShip")))
            assertEquals(emptySet(), repository.unlock(setOf("NowShip")))

            assertEquals(
                AppIconUnlocks(
                    unlocked = setOf("NowShip"),
                    unannounced = setOf("NowShip"),
                    unsynced = setOf("NowShip"),
                ),
                repository.observe().first(),
            )
            assertEquals(setOf("NowShip"), store.state.value.unlocked)
        }

    @Test
    fun pushSendsTheSortedUnionOfEverythingKnownAndNothingElse() =
        unlockTest(
            initial = AppIconUnlockState().absorbingServer(setOf("Paper", "Mystery")),
            respond = { respondUnlocked(listOf("Mystery", "NowShip", "Paper")) },
        ) { store, repository, requests ->
            repository.unlock(setOf("NowShip"))

            assertEquals(Outcome.Ok(Unit), repository.pushUnsynced())

            assertEquals(listOf("""{"unlockedAppIcons":["Mystery","NowShip","Paper"]}"""), requests)
            assertEquals(emptySet(), store.state.value.unsynced)
            assertEquals(setOf("NowShip"), store.state.value.unannounced)
        }

    @Test
    fun aFailedPushKeepsTheUnlockAndTheNextOneSendsItAgain() {
        var online = false
        unlockTest(
            respond = {
                if (online) respondUnlocked(listOf("NowShip")) else throw IOException("offline")
            },
        ) { store, repository, requests ->
            repository.unlock(setOf("NowShip"))

            assertEquals(Outcome.Err(SettingsError.NoConnection), repository.pushUnsynced())
            assertEquals(setOf("NowShip"), store.state.value.unlocked)
            assertEquals(setOf("NowShip"), store.state.value.unsynced)

            online = true
            assertEquals(Outcome.Ok(Unit), repository.pushUnsynced())
            assertEquals(emptySet(), store.state.value.unsynced)
            assertEquals(2, requests.size)
        }
    }

    @Test
    fun aRejectedPushKeepsTheUnlock() =
        unlockTest(
            respond = { respond(content = "", status = HttpStatusCode.ServiceUnavailable) },
        ) { store, repository, _ ->
            repository.unlock(setOf("NowShip"))

            assertEquals(Outcome.Err(SettingsError.Server(null)), repository.pushUnsynced())
            assertEquals(setOf("NowShip"), store.state.value.unsynced)
        }

    @Test
    fun nothingIsSentWhileTheServerHasEverything() =
        unlockTest(
            initial = AppIconUnlockState(unlocked = setOf("NowShip"), synced = setOf("NowShip")),
            respond = { error("Unexpected request ${it.url}") },
        ) { _, repository, requests ->
            assertEquals(Outcome.Ok(Unit), repository.pushUnsynced())
            assertEquals(emptyList(), requests)
        }

    @Test
    fun anAcceptedPushTheServerDoesNotEchoCountsAsSynced() =
        unlockTest(respond = { respondUnlocked(null) }) { store, repository, _ ->
            repository.unlock(setOf("NowShip"))

            assertEquals(Outcome.Ok(Unit), repository.pushUnsynced())
            assertEquals(emptySet(), store.state.value.unsynced)
        }

    @Test
    fun iconsTheServerAddsInItsAnswerUnlockSilently() =
        unlockTest(respond = { respondUnlocked(listOf("NowShip", "Paper")) }) { store, repository, _ ->
            repository.unlock(setOf("NowShip"))

            repository.pushUnsynced()

            assertEquals(setOf("NowShip", "Paper"), store.state.value.unlocked)
            assertEquals(setOf("NowShip"), store.state.value.unannounced)
        }

    @Test
    fun anAnnouncedUnlockStopsBeingUnannounced() =
        unlockTest(respond = { error("Unexpected request ${it.url}") }) { _, repository, _ ->
            repository.unlock(setOf("NowShip"))

            repository.markAnnounced(setOf("NowShip"))

            assertEquals(emptySet(), repository.observe().first().unannounced)
        }

    private fun unlockTest(
        initial: AppIconUnlockState = AppIconUnlockState(),
        respond: suspend MockRequestHandleScope.(HttpRequestData) -> HttpResponseData,
        test: suspend (MemoryAppIconUnlockStore, AppIconUnlockRepositoryImpl, List<String>) -> Unit,
    ) = runBlocking {
        val requests = mutableListOf<String>()
        val client = HttpClient(
            MockEngine { request ->
                assertEquals(HttpMethod.Patch, request.method)
                assertEquals("/api/me/settings", request.url.encodedPath)
                requests += request.body.toByteArray().decodeToString()
                respond(request)
            },
        ) {
            expectSuccess = false
            install(ContentNegotiation) { json(apiJson()) }
            defaultRequest { url("https://melon.test/") }
        }
        try {
            val store = MemoryAppIconUnlockStore(initial)
            test(store, AppIconUnlockRepositoryImpl(store, SettingsApi(client), Logger), requests)
        } finally {
            client.close()
        }
    }
}

internal fun MockRequestHandleScope.respondUnlocked(unlockedAppIcons: List<String>?): HttpResponseData {
    val unlocked = unlockedAppIcons?.joinToString(prefix = ",\"unlockedAppIcons\":[", postfix = "]") { "\"$it\"" }
    return respond(
        content = """
            {"ok":true,"data":{"settings":{
              "gradeSpoiler":0,
              "notifMsgBroadcast":true,
              "notifMsgClass":true,
              "notifMsgDirect":true,
              "notifGradePosted":true,
              "notifGradeChanged":true,
              "notifGradeDateChanged":true,
              "notifClassLocation":true,
              "notifClassMaterial":true,
              "notifClassSubject":true${unlocked.orEmpty()}
            }}}
        """.trimIndent(),
        status = HttpStatusCode.OK,
        headers = headersOf(HttpHeaders.ContentType, ContentType.Application.Json.toString()),
    )
}
