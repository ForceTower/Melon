package dev.forcetower.unes.wear.surfaces

import android.content.Context
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.ui.feature.today.FinalStretch
import dev.forcetower.unes.wear.ui.feature.today.toHero
import io.mockk.every
import io.mockk.mockk
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertNull
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone

internal class WatchSurfacesTest {
    private val context = mockk<Context> {
        every { getString(R.string.surface_class_until, "20:40") } returns "até 20:40"
        every { getString(R.string.class_time_room, "19:00", "PA 204") } returns "19:00 · PA 204"
        every { getString(R.string.class_time_room, "até 20:40", "PA 204") } returns "até 20:40 · PA 204"
    }

    @Test
    fun `a countdown ticking on is not a change`() {
        val before = glance(nowClass = nowClass(startsInMinutes = 38))
        val after = before.copy(now = before.now + 1.minutes, nowClass = nowClass(startsInMinutes = 37))

        assertNotEquals(before, after)
        assertEquals(before.atRest(), after.atRest())
    }

    @Test
    fun `a class starting or changing is a change`() {
        val upcoming = glance(nowClass = nowClass(startsInMinutes = 0))

        assertNotEquals(
            upcoming.atRest(),
            upcoming.copy(nowClass = nowClass(startsInMinutes = 0, happeningNow = true)).atRest(),
        )
        assertNotEquals(upcoming.atRest(), upcoming.copy(nowClass = nowClass(room = "PA 108")).atRest())
        assertNotEquals(upcoming.atRest(), upcoming.copy(nowClass = null).atRest())
    }

    @Test
    fun `everything else the surfaces draw is a change`() {
        val glance = glance(nowClass = nowClass())

        assertNotEquals(glance.atRest(), glance.copy(signedIn = false).atRest())
        assertNotEquals(glance.atRest(), glance.copy(unreadCount = 3).atRest())
        assertNotEquals(glance.atRest(), glance.copy(finalStretch = FinalStretch(22, "2025.1")).atRest())
        assertNotEquals(glance.atRest(), glance.copy(today = LocalDate(2025, 3, 12)).atRest())
        assertNotEquals(
            glance.atRest(),
            glance.copy(timeline = listOf(todayItem(OverviewClassState.NOW))).atRest(),
        )
    }

    @Test
    fun `a countdown rounds down to its largest unit`() {
        assertEquals(Countdown(38, CountdownUnit.Minutes), nowClass(startsInMinutes = 38).toHero().countdown())
        assertEquals(Countdown(0, CountdownUnit.Minutes), nowClass(startsInMinutes = 0).toHero().countdown())
        assertEquals(Countdown(1, CountdownUnit.Hours), nowClass(startsInMinutes = 60).toHero().countdown())
        assertEquals(Countdown(2, CountdownUnit.Hours), nowClass(startsInMinutes = 179).toHero().countdown())
        assertEquals(Countdown(1, CountdownUnit.Days), nowClass(startsInMinutes = 2000).toHero().countdown())
    }

    @Test
    fun `a running class counts down to its end`() {
        val running = nowClass(startsInMinutes = -62, happeningNow = true)

        assertEquals(Countdown(38, CountdownUnit.Minutes), running.toHero().countdown())
        assertNull(running.copy(endTime = null).toHero().countdown())
    }

    @Test
    fun `the schedule line leads with the start, or with the end while the class runs`() {
        assertEquals("19:00 · PA 204", nowClass().toHero().scheduleLine(context))
        assertEquals("19:00", nowClass(room = null).toHero().scheduleLine(context))
        assertEquals(
            "até 20:40 · PA 204",
            nowClass(startsInMinutes = -62, happeningNow = true).toHero().scheduleLine(context),
        )
    }

    private fun glance(nowClass: OverviewNowClass?) =
        WatchGlance(
            signedIn = true,
            now = Instant.parse("2025-03-11T21:22:00Z"),
            timeZone = TimeZone.of("America/Bahia"),
            today = LocalDate(2025, 3, 11),
            nowClass = nowClass,
            timeline = listOf(todayItem(OverviewClassState.NEXT)),
            unreadCount = 2,
            featuredMessage = null,
            finalStretch = FinalStretch(23, "2025.1"),
        )

    private fun todayItem(state: OverviewClassState) =
        OverviewTodayItem(
            classId = "class-1",
            offerId = "offer-1",
            code = "EXA854",
            title = "Cálculo III",
            startTime = "19:00:00",
            endTime = "20:40:00",
            roomLocation = "PA 204",
            topic = null,
            state = state,
        )

    private fun nowClass(
        startsInMinutes: Int = 38,
        happeningNow: Boolean = false,
        room: String? = "PA 204",
    ) = OverviewNowClass(
        offerId = "offer-1",
        code = "EXA854",
        title = "Cálculo III",
        teacherName = null,
        roomLocation = room,
        startTime = "19:00:00",
        endTime = "20:40:00",
        startsInMinutes = startsInMinutes,
        topic = null,
        isHappeningNow = happeningNow,
    )
}
