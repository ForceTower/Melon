package dev.forcetower.unes.ui.feature.overview

import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.unes.wear.WatchAppPromptStore
import dev.forcetower.unes.wear.WatchCompanion
import dev.forcetower.unes.wear.WatchNode
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.every
import io.mockk.mockk
import io.mockk.unmockkAll
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

@OptIn(ExperimentalCoroutinesApi::class)
internal class WatchAppPromptViewModelTest {
    private val watch = WatchNode(id = "node-1", name = "Pixel Watch 3")
    private val companion = FakeWatchCompanion()
    private val foreground = FakeForegroundSignal()
    private val sheetSeen = MutableStateFlow(false)
    private val cardDismissed = MutableStateFlow(false)
    private val store = mockk<WatchAppPromptStore>()

    @BeforeTest
    fun setup() {
        Dispatchers.setMain(StandardTestDispatcher())
        every { store.sheetSeen } returns sheetSeen
        every { store.cardDismissed } returns cardDismissed
        coEvery { store.markSheetSeen() } answers { sheetSeen.value = true }
        coEvery { store.dismissCard() } answers { cardDismissed.value = true }
    }

    @AfterTest
    fun tearDown() {
        unmockkAll()
        Dispatchers.resetMain()
    }

    @Test
    fun aConnectedWatchWithoutTheAppGetsTheSheetOnceAndTheCard() =
        runTest {
            companion.watch = watch
            val model = model()
            val effects = collectEffects(model)
            advanceUntilIdle()

            assertEquals(listOf<WatchAppPromptEffect>(WatchAppPromptEffect.ShowSheet), effects)
            assertTrue(model.state.value.showCard)
            assertEquals(watch, model.state.value.watch)

            foreground.pulse()
            advanceUntilIdle()

            assertEquals(1, effects.size)
            assertTrue(model.state.value.showCard)
            coVerify(exactly = 1) { store.markSheetSeen() }
        }

    @Test
    fun withoutAWatchNothingShows() =
        runTest {
            val model = model()
            val effects = collectEffects(model)
            advanceUntilIdle()

            assertTrue(effects.isEmpty())
            assertFalse(model.state.value.showCard)
            assertNull(model.state.value.watch)
            coVerify(exactly = 0) { store.markSheetSeen() }
        }

    @Test
    fun dismissingTheCardKeepsItAway() =
        runTest {
            companion.watch = watch
            sheetSeen.value = true
            val model = model()
            val effects = collectEffects(model)
            advanceUntilIdle()
            assertTrue(model.state.value.showCard)

            model.onIntent(WatchAppPromptIntent.CardDismissed)
            advanceUntilIdle()

            assertFalse(model.state.value.showCard)
            assertTrue(effects.isEmpty())
            coVerify(exactly = 1) { store.dismissCard() }
        }

    @Test
    fun theCardLeavesOnceTheWatchHasTheApp() =
        runTest {
            companion.watch = watch
            sheetSeen.value = true
            val model = model()
            advanceUntilIdle()
            assertTrue(model.state.value.showCard)

            companion.watch = null
            foreground.pulse()
            advanceUntilIdle()

            assertFalse(model.state.value.showCard)
        }

    @Test
    fun installOpensTheStoreOnThatWatchAndReportsWhetherItTookIt() =
        runTest {
            companion.watch = watch
            sheetSeen.value = true
            val model = model()
            val effects = collectEffects(model)
            advanceUntilIdle()

            model.onIntent(WatchAppPromptIntent.InstallTapped)
            advanceUntilIdle()
            companion.storeOpens = false
            model.onIntent(WatchAppPromptIntent.InstallTapped)
            advanceUntilIdle()

            assertEquals(listOf(watch, watch), companion.storeRequests)
            assertEquals(
                listOf<WatchAppPromptEffect>(
                    WatchAppPromptEffect.StoreOpened(onWatch = true),
                    WatchAppPromptEffect.StoreOpened(onWatch = false),
                ),
                effects,
            )
        }

    private fun model() = WatchAppPromptViewModel(companion, store, foreground)

    private fun TestScope.collectEffects(model: WatchAppPromptViewModel): List<WatchAppPromptEffect> {
        val effects = mutableListOf<WatchAppPromptEffect>()
        backgroundScope.launch(UnconfinedTestDispatcher(testScheduler)) { model.effects.toList(effects) }
        return effects
    }
}

private class FakeWatchCompanion : WatchCompanion {
    var watch: WatchNode? = null
    var storeOpens = true
    val storeRequests = mutableListOf<WatchNode>()

    override suspend fun watchWithoutApp(): WatchNode? = watch

    override suspend fun openStoreOnWatch(watch: WatchNode): Boolean {
        storeRequests += watch
        return storeOpens
    }
}

private class FakeForegroundSignal : ForegroundSignal {
    override val pulses: SharedFlow<Unit>
        field = MutableSharedFlow<Unit>(extraBufferCapacity = 1)

    override fun pulse() {
        pulses.tryEmit(Unit)
    }
}
