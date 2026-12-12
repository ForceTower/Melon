package dev.forcetower.melon.core.sync

import androidx.room3.Room
import androidx.sqlite.driver.bundled.BundledSQLiteDriver
import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.database.MelonDatabase
import dev.forcetower.melon.core.storage.AppIconUnlockState
import dev.forcetower.melon.core.storage.AppIconUnlockStore
import dev.forcetower.melon.core.sync.data.network.MirrorApi
import dev.forcetower.melon.core.sync.data.repository.MirrorRepositoryImpl
import io.ktor.client.HttpClient
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.MockRequestHandleScope
import io.ktor.client.engine.mock.respond
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.client.request.HttpRequestData
import io.ktor.client.request.HttpResponseData
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import io.ktor.serialization.kotlinx.json.json
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject

internal val testJson = Json { ignoreUnknownKeys = true }

internal fun contractFixture(path: String): JsonObject =
    requireNotNull(MirrorRepositoryImpl::class.java.getResourceAsStream(path)).bufferedReader().use {
        testJson.parseToJsonElement(it.readText()).jsonObject
    }

// The handler gets the repository so it can interleave a second sync with
// the request it is answering.
internal fun mirrorTest(
    respond: suspend MockRequestHandleScope.(HttpRequestData, MirrorRepositoryImpl) -> HttpResponseData,
    appIconUnlocks: AppIconUnlockStore = RecordingAppIconUnlockStore(),
    test: suspend (MelonDatabase, MirrorRepositoryImpl) -> Unit,
) = runBlocking {
    val database = Room.inMemoryDatabaseBuilder<MelonDatabase>()
        .setDriver(BundledSQLiteDriver())
        .setQueryCoroutineContext(Dispatchers.IO)
        .build()
    lateinit var repository: MirrorRepositoryImpl
    val client = HttpClient(MockEngine { request -> respond(request, repository) }) {
        expectSuccess = false
        install(ContentNegotiation) { json(testJson) }
        defaultRequest { url("https://melon.test/") }
    }
    repository = MirrorRepositoryImpl(
        api = MirrorApi(client),
        userDao = database.userDao(),
        studentDao = database.studentDao(),
        semesterDao = database.semesterDao(),
        academicDao = database.academicDao(),
        messageDao = database.messageDao(),
        calendarEventDao = database.calendarEventDao(),
        userSettingsDao = database.userSettingsDao(),
        appIconUnlocks = appIconUnlocks,
        logger = Logger,
    )
    try {
        test(database, repository)
    } finally {
        client.close()
        database.close()
    }
}

internal class RecordingAppIconUnlockStore : AppIconUnlockStore {
    val absorbed = mutableListOf<Set<String>>()

    override val state: Flow<AppIconUnlockState> = emptyFlow()

    override suspend fun unlock(icons: Set<String>): Set<String> = emptySet()

    override suspend fun absorbServer(icons: Set<String>) {
        absorbed += icons
    }

    override suspend fun markAnnounced(icons: Set<String>) = Unit
}

internal fun MockRequestHandleScope.respondEnvelope(data: String): HttpResponseData =
    respond(
        content = """{"ok":true,"data":$data}""",
        status = HttpStatusCode.OK,
        headers = headersOf(HttpHeaders.ContentType, ContentType.Application.Json.toString()),
    )
