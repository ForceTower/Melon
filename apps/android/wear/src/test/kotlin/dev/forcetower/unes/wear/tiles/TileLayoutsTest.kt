package dev.forcetower.unes.wear.tiles

import android.content.Context
import android.content.res.Resources
import android.graphics.Color
import androidx.wear.protolayout.ActionBuilders.AndroidStringExtra
import androidx.wear.protolayout.ActionBuilders.LaunchAction
import androidx.wear.protolayout.DeviceParametersBuilders.DEVICE_PLATFORM_WEAR_OS
import androidx.wear.protolayout.DeviceParametersBuilders.DeviceParameters
import androidx.wear.protolayout.DeviceParametersBuilders.SCREEN_SHAPE_ROUND
import androidx.wear.protolayout.LayoutElementBuilders.Box
import androidx.wear.protolayout.LayoutElementBuilders.Column
import androidx.wear.protolayout.LayoutElementBuilders.LayoutElement
import androidx.wear.protolayout.LayoutElementBuilders.Row
import androidx.wear.protolayout.LayoutElementBuilders.Text
import androidx.wear.protolayout.ModifiersBuilders.Modifiers
import androidx.wear.protolayout.expression.VersionBuilders.VersionInfo
import androidx.wear.protolayout.material3.MaterialScope
import androidx.wear.protolayout.material3.materialScope
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedItem
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.unes.wear.MainActivity
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.surfaces.WatchGlance
import dev.forcetower.unes.wear.ui.feature.today.toHero
import dev.forcetower.unes.wear.ui.navigation.WearLaunch
import io.mockk.every
import io.mockk.mockk
import io.mockk.mockkStatic
import io.mockk.unmockkStatic
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.time.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone

// Strings resolve to "#<resource id>", so a layout is checked by what it shows and where it leads.
internal class TileLayoutsTest {
    private val resources = mockk<Resources> {
        every { getQuantityString(any(), any(), *anyVararg()) } answers { string(firstArg()) }
    }
    private val context = mockk<Context> {
        every { packageName } returns "com.forcetower.uefs"
        every { resources } returns this@TileLayoutsTest.resources
        every { getString(any()) } answers { string(firstArg()) }
        every { getString(any(), *anyVararg()) } answers { string(firstArg()) }
    }

    // The Material tokens build their default palette with the framework's Color, absent off-device.
    @BeforeTest
    fun stubFrameworkColor() {
        mockkStatic(Color::class)
        every { Color.rgb(any<Int>(), any<Int>(), any<Int>()) } returns 0
    }

    @AfterTest
    fun restoreFrameworkColor() = unmockkStatic(Color::class)

    @Test
    fun `the next class tile counts down and opens the discipline and the day`() {
        val tile = tile { nextClassTile(nowClass(startsInMinutes = 38).toHero()) }

        assertContains(tile.texts(), string(R.string.surface_next_class))
        assertContains(tile.texts(), "38")
        assertContains(tile.texts(), "Cálculo III")
        assertEquals(listOf(WearLaunch.Discipline("offer-1"), WearLaunch.Today), tile.launches())
    }

    @Test
    fun `the next class tile is titled now while the class runs`() {
        val tile = tile { nextClassTile(nowClass(startsInMinutes = -62, happeningNow = true).toHero()) }

        assertContains(tile.texts(), string(R.string.hero_now))
        assertContains(tile.texts(), "38")
    }

    @Test
    fun `the next class tile says so when there is no class`() {
        val tile = tile { nextClassTile(null) }

        assertContains(tile.texts(), string(R.string.tile_next_class_empty))
        assertEquals(listOf(WearLaunch.Today, WearLaunch.Today), tile.launches())
    }

    @Test
    fun `the day tile lists four classes and opens the day and the week`() {
        val states = listOf(
            OverviewClassState.DONE,
            OverviewClassState.DONE,
            OverviewClassState.NEXT,
            OverviewClassState.LATER,
            OverviewClassState.LATER,
        )
        val tile = tile { dayTile(states.mapIndexed { index, state -> todayItem("Aula ${index + 1}", state) }) }

        assertEquals(listOf("Aula 2", "Aula 3", "Aula 4", "Aula 5"), tile.texts().filter { it.startsWith("Aula") })
        assertEquals(listOf(WearLaunch.Today, WearLaunch.Week), tile.launches())
    }

    @Test
    fun `the day tile says so when there are no classes`() {
        val tile = tile { dayTile(emptyList()) }

        assertContains(tile.texts(), string(R.string.today_day_empty))
    }

    @Test
    fun `the messages tile shows the featured message and opens it and the inbox`() {
        val message = message(subject = "  Prova\n adiada ")
        val tile = tile { messagesTile(glance(unreadCount = 3, featuredMessage = message)) }

        assertContains(tile.texts(), "Dra. Helena Braga")
        assertContains(tile.texts(), "Prova adiada")
        assertContains(tile.texts(), string(R.plurals.tile_messages_more_unread))
        assertEquals(listOf(WearLaunch.Message("message-1"), WearLaunch.Messages), tile.launches())
    }

    @Test
    fun `the messages tile falls back to the content and says so when the inbox is empty`() {
        val withoutSubject = tile { messagesTile(glance(unreadCount = 0, featuredMessage = message(subject = " "))) }
        val empty = tile { messagesTile(glance(unreadCount = 0, featuredMessage = null)) }

        assertContains(withoutSubject.texts(), "A prova foi adiada.")
        assertContains(withoutSubject.texts(), string(R.string.messages_all_read))
        assertContains(empty.texts(), string(R.string.messages_empty))
        assertEquals(listOf(WearLaunch.Messages, WearLaunch.Messages), empty.launches())
    }

    @Test
    fun `a signed-out tile only opens the app`() {
        val tile = tile { signedOutTile("Seu dia") }

        assertContains(tile.texts(), string(R.string.signed_out_title))
        assertEquals(listOf(WearLaunch.Today, WearLaunch.Today), tile.launches())
    }

    private fun string(id: Int) = "#$id"

    private fun tile(layout: MaterialScope.() -> LayoutElement): LayoutElement =
        materialScope(
            context = context,
            deviceConfiguration = DeviceParameters.Builder()
                .setScreenWidthDp(192)
                .setScreenHeightDp(192)
                .setScreenDensity(2f)
                .setFontScale(1f)
                .setScreenShape(SCREEN_SHAPE_ROUND)
                .setDevicePlatform(DEVICE_PLATFORM_WEAR_OS)
                .setRendererSchemaVersion(VersionInfo.Builder().setMajor(1).setMinor(400).build())
                .build(),
            allowDynamicTheme = false,
            defaultColorScheme = TileColorScheme,
            layout = layout,
        )

    private fun LayoutElement.children(): List<LayoutElement> =
        when (this) {
            is Box -> contents
            is Column -> contents
            is Row -> contents
            else -> emptyList()
        }

    private fun LayoutElement.modifiers(): Modifiers? =
        when (this) {
            is Box -> modifiers
            is Column -> modifiers
            is Row -> modifiers
            else -> null
        }

    private fun LayoutElement.texts(): List<String> =
        listOfNotNull((this as? Text)?.text?.value) + children().flatMap { it.texts() }

    private fun LayoutElement.launches(): List<WearLaunch> =
        listOfNotNull(launch()) + children().flatMap { it.launches() }

    private fun LayoutElement.launch(): WearLaunch? {
        val activity = (modifiers()?.clickable?.onClick as? LaunchAction)?.androidActivity ?: return null
        assertEquals("com.forcetower.uefs", activity.packageName)
        assertEquals(MainActivity::class.java.name, activity.className)
        val extras = activity.keyToExtraMapping.mapValues { (it.value as AndroidStringExtra).value }
        return WearLaunch.parse(extras[WearLaunch.EXTRA_DESTINATION], extras[WearLaunch.EXTRA_ARGUMENT])
    }

    private fun glance(
        unreadCount: Int,
        featuredMessage: MessageFeedItem?,
    ) = WatchGlance(
        signedIn = true,
        now = Instant.parse("2025-03-11T21:22:00Z"),
        timeZone = TimeZone.of("America/Bahia"),
        today = LocalDate(2025, 3, 11),
        nowClass = null,
        timeline = emptyList(),
        unreadCount = unreadCount,
        featuredMessage = featuredMessage,
        finalStretch = null,
    )

    private fun message(subject: String?) =
        mockk<MessageFeedItem> {
            every { id } returns "message-1"
            every { senderName } returns "Dra. Helena Braga"
            every { this@mockk.subject } returns subject
            every { content } returns "A prova foi adiada."
            every { timestamp } returns "2025-03-11T19:20:00Z"
            every { isUnread } returns true
        }

    private fun todayItem(
        title: String,
        state: OverviewClassState,
    ) = OverviewTodayItem(
        classId = title,
        offerId = "offer-1",
        code = "EXA854",
        title = title,
        startTime = "19:00:00",
        endTime = "20:40:00",
        roomLocation = "PA 204",
        topic = null,
        state = state,
    )

    private fun nowClass(
        startsInMinutes: Int,
        happeningNow: Boolean = false,
    ) = OverviewNowClass(
        offerId = "offer-1",
        code = "EXA854",
        title = "Cálculo III",
        teacherName = null,
        roomLocation = "PA 204",
        startTime = "19:00:00",
        endTime = "20:40:00",
        startsInMinutes = startsInMinutes,
        topic = null,
        isHappeningNow = happeningNow,
    )
}
