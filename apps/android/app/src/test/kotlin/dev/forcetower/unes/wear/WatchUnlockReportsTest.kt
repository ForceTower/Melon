package dev.forcetower.unes.wear

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.companion.CompanionCodec
import dev.forcetower.melon.core.companion.CompanionUnlocks
import dev.forcetower.melon.feature.settings.domain.usecase.UnlockAppIconsUseCase
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.mockk
import io.mockk.unmockkAll
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlinx.coroutines.test.runTest

internal class WatchUnlockReportsTest {
    private val unlockAppIcons = mockk<UnlockAppIconsUseCase>()
    private val reports = WatchUnlockReports(unlockAppIcons, Logger)

    @BeforeTest
    fun setup() {
        coEvery { unlockAppIcons(any()) } answers { firstArg() }
    }

    @AfterTest
    fun tearDown() {
        unmockkAll()
    }

    @Test
    fun theShipTheWatchFoundIsUnlocked() =
        runTest {
            reports.received(report(CompanionUnlocks.NOW_SHIP_ICON))

            coVerify(exactly = 1) { unlockAppIcons(setOf("NowShip")) }
        }

    @Test
    fun onlySecretsThisBuildHasAnIconForAreUnlocked() =
        runTest {
            reports.received(report("Aurora", "Paper", "NowShip", "NowShip"))

            coVerify(exactly = 1) { unlockAppIcons(setOf("NowShip")) }
        }

    @Test
    fun aReportWithNothingToUnlockChangesNothing() =
        runTest {
            reports.received(report())
            reports.received(report("Aurora", "Paper"))

            coVerify(exactly = 0) { unlockAppIcons(any()) }
        }

    @Test
    fun anUnreadableReportIsDropped() =
        runTest {
            reports.received(null)
            reports.received("not json".encodeToByteArray())
            reports.received("""{"appIcons":"NowShip"}""".encodeToByteArray())

            coVerify(exactly = 0) { unlockAppIcons(any()) }
        }

    private fun report(vararg icons: String) = CompanionCodec.encode(CompanionUnlocks(icons.toList()))
}
