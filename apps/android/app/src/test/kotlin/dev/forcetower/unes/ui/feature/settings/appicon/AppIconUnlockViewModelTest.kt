package dev.forcetower.unes.ui.feature.settings.appicon

import dev.forcetower.melon.feature.settings.domain.model.AppIconUnlocks
import dev.forcetower.melon.feature.settings.domain.usecase.MarkAppIconsAnnouncedUseCase
import dev.forcetower.melon.feature.settings.domain.usecase.ObserveAppIconUnlocksUseCase
import dev.forcetower.unes.appicon.AppIcon
import dev.forcetower.unes.appicon.FakeLauncherIconSwitcher
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.every
import io.mockk.mockk
import io.mockk.unmockkAll
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

@OptIn(ExperimentalCoroutinesApi::class)
internal class AppIconUnlockViewModelTest {
    private val unlocks = MutableStateFlow(AppIconUnlocks())
    private val observeUnlocks = mockk<ObserveAppIconUnlocksUseCase>()
    private val markAnnounced = mockk<MarkAppIconsAnnouncedUseCase>()
    private val launcherIcons = FakeLauncherIconSwitcher()

    @BeforeTest
    fun setup() {
        Dispatchers.setMain(StandardTestDispatcher())
        every { observeUnlocks() } returns unlocks
        coEvery { markAnnounced(any()) } answers {
            val announced = firstArg<Set<String>>()
            unlocks.update { it.copy(unannounced = it.unannounced - announced) }
        }
    }

    @AfterTest
    fun tearDown() {
        unmockkAll()
        Dispatchers.resetMain()
    }

    @Test
    fun aSecretFoundOnThisDeviceIsCelebratedUntilItIsAnswered() =
        runTest {
            val model = model()
            advanceUntilIdle()
            assertEquals(emptyList(), model.state.value.celebrating)

            unlocks.value = AppIconUnlocks(unlocked = setOf("NowShip"), unannounced = setOf("NowShip"))
            advanceUntilIdle()
            assertEquals(listOf(AppIcon.NowShip), model.state.value.celebrating)
            coVerify(exactly = 0) { markAnnounced(any()) }

            model.onIntent(AppIconUnlockIntent.Dismissed)
            advanceUntilIdle()

            assertEquals(emptyList(), model.state.value.celebrating)
            coVerify(exactly = 1) { markAnnounced(setOf("NowShip")) }
            assertEquals(emptyList(), launcherIcons.requests)
        }

    @Test
    fun usingTheIconFromTheSheetSwitchesTheLauncherIcon() =
        runTest {
            unlocks.value = AppIconUnlocks(unlocked = setOf("NowShip"), unannounced = setOf("NowShip"))
            val model = model()
            advanceUntilIdle()

            model.onIntent(AppIconUnlockIntent.UseTapped(AppIcon.NowShip))
            advanceUntilIdle()

            assertEquals(listOf(AppIcon.NowShip), launcherIcons.requests)
            assertEquals(emptyList(), model.state.value.celebrating)
            coVerify(exactly = 1) { markAnnounced(setOf("NowShip")) }
        }

    @Test
    fun iconsAlreadyAnnouncedOrUnknownToThisBuildAreNotCelebrated() =
        runTest {
            unlocks.value = AppIconUnlocks(unlocked = setOf("NowShip", "Paper"), unannounced = setOf("Paper"))
            val model = model()
            advanceUntilIdle()

            assertEquals(emptyList(), model.state.value.celebrating)
        }

    private fun model() = AppIconUnlockViewModel(observeUnlocks, markAnnounced, launcherIcons)
}
