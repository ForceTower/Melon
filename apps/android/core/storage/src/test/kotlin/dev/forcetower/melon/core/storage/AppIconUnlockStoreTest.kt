package dev.forcetower.melon.core.storage

import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import java.io.File
import kotlin.io.path.createTempDirectory
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.runTest

internal class AppIconUnlockStoreTest {
    private val directory = createTempDirectory("app-icon-unlocks").toFile()

    @AfterTest
    fun tearDown() {
        directory.deleteRecursively()
    }

    @Test
    fun anUnlockIsKeptUnannouncedAndUnsyncedAndReportedOnce() =
        runTest {
            val store = store()

            assertEquals(setOf("NowShip"), store.unlock(setOf("NowShip")))
            assertEquals(emptySet(), store.unlock(setOf("NowShip")))

            val state = store.state.first()
            assertEquals(setOf("NowShip"), state.unlocked)
            assertEquals(setOf("NowShip"), state.unannounced)
            assertEquals(setOf("NowShip"), state.unsynced)
        }

    @Test
    fun whatTheServerAlreadyKnewUnlocksWithoutAnAnnouncement() =
        runTest {
            val store = store()

            store.absorbServer(setOf("NowShip", "Paper"))

            val state = store.state.first()
            assertEquals(setOf("NowShip", "Paper"), state.unlocked)
            assertEquals(emptySet(), state.unannounced)
            assertEquals(emptySet(), state.unsynced)
        }

    @Test
    fun theServerConfirmingALocalFindLeavesItToBeAnnounced() =
        runTest {
            val store = store()
            store.unlock(setOf("NowShip"))

            store.absorbServer(setOf("NowShip"))

            val state = store.state.first()
            assertEquals(setOf("NowShip"), state.unannounced)
            assertEquals(emptySet(), state.unsynced)
        }

    @Test
    fun aServerThatLacksALocalFindNeverTakesItAway() =
        runTest {
            val store = store()
            store.unlock(setOf("NowShip"))
            store.absorbServer(setOf("NowShip"))

            store.absorbServer(setOf("Paper"))

            val state = store.state.first()
            assertEquals(setOf("NowShip", "Paper"), state.unlocked)
            assertEquals(setOf("NowShip"), state.unsynced)
        }

    @Test
    fun anAnnouncedFindStaysAnnounced() =
        runTest {
            val store = store()
            store.unlock(setOf("NowShip"))

            store.markAnnounced(setOf("NowShip"))

            assertEquals(emptySet(), store.state.first().unannounced)
        }

    @Test
    fun unlocksSurviveANewProcess() =
        runTest {
            store("first").unlock(setOf("NowShip"))
            val file = File(directory, "first.preferences_pb")

            val reopened = DataStoreAppIconUnlockStore(
                PreferenceDataStoreFactory.create(scope = backgroundScope) {
                    file.copyTo(File(directory, "second.preferences_pb"))
                },
            )

            assertEquals(setOf("NowShip"), reopened.state.first().unlocked)
        }

    private fun TestScope.store(name: String = "unlocks") =
        DataStoreAppIconUnlockStore(
            PreferenceDataStoreFactory.create(scope = backgroundScope) { File(directory, "$name.preferences_pb") },
        )
}
