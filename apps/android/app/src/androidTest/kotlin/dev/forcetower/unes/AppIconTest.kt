package dev.forcetower.unes

import android.content.Intent
import android.graphics.Bitmap
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import co.touchlab.kermit.Logger
import dev.forcetower.unes.appicon.AppIcon
import dev.forcetower.unes.appicon.PackageManagerLauncherIconSwitcher
import dev.forcetower.unes.designsystem.theme.MelonTheme
import dev.forcetower.unes.ui.feature.settings.components.AppIconCard
import java.io.File
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

internal class AppIconTest {
    @get:Rule
    val compose = createAndroidComposeRule<ScenarioRenderActivity>()

    @Test
    fun theCardHidesASecretUntilItIsUnlocked() {
        val taps = mutableListOf<AppIcon>()
        compose.setContent {
            MelonTheme {
                Column(
                    modifier = Modifier.background(MaterialTheme.colorScheme.background).padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    AppIconCard(selected = AppIcon.Aurora, unlocked = emptySet(), onTap = {})
                    AppIconCard(selected = AppIcon.Aurora, unlocked = setOf(AppIcon.NowShip), onTap = { taps += it })
                }
            }
        }

        compose.onNodeWithText(compose.activity.getString(R.string.settings_app_icon_locked)).assertIsDisplayed()
        val shipName = compose.activity.getString(R.string.settings_app_icon_now_ship)
        compose.onNodeWithText(shipName).assertIsDisplayed()
        compose.waitForIdle()
        val directory = File(compose.activity.getExternalFilesDir(null), "scenario-evidence").apply { mkdirs() }
        File(directory, "settings-app-icon-card.png").outputStream().use {
            compose.onRoot().captureToImage().asAndroidBitmap().compress(Bitmap.CompressFormat.PNG, 100, it)
        }

        compose.onNodeWithText(shipName).performClick()
        assertEquals(listOf(AppIcon.NowShip), taps)
    }

    @Test
    fun switchingTheIconMovesTheOnlyLauncherEntryAndBack() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val switcher = PackageManagerLauncherIconSwitcher(context, Logger)

        fun launcherEntries() =
            context.packageManager
                .queryIntentActivities(
                    Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setPackage(context.packageName),
                    0,
                ).map { it.activityInfo.name to it.activityInfo.targetActivity }

        val real = MelonActivity::class.java.name
        assertEquals(listOf(AppIcon.Aurora.launcherAlias to real), launcherEntries())
        try {
            assertTrue(runBlocking { switcher.switchTo(AppIcon.NowShip) })
            assertEquals(listOf(AppIcon.NowShip.launcherAlias to real), launcherEntries())
        } finally {
            runBlocking { switcher.switchTo(AppIcon.Aurora) }
        }
        assertEquals(listOf(AppIcon.Aurora.launcherAlias to real), launcherEntries())
    }
}
