package dev.forcetower.unes.wear.ongoing

import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.unes.wear.surfaces.WatchGlance
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.time.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toInstant

internal class ClassBoundaryAlarmTest {
    private val zone = TimeZone.of("America/Bahia")
    private val today = LocalDate(2025, 3, 11)
    private val timeline = listOf(
        todayItem("10:00:00", "11:40:00"),
        todayItem("19:00:00", "20:40:00"),
        todayItem("21:00:00", "22:40:00"),
    )

    @Test
    fun `the alarm waits for the next class to start`() {
        assertEquals(at(19, 0), nextClassBoundary(glance(now = at(18, 22))))
    }

    @Test
    fun `during a class the alarm waits for its end`() {
        assertEquals(at(20, 40), nextClassBoundary(glance(now = at(19, 30))))
    }

    @Test
    fun `a boundary that just fired is not armed again`() {
        assertEquals(at(20, 40), nextClassBoundary(glance(now = at(19, 0))))
    }

    @Test
    fun `after the last class the alarm waits for midnight`() {
        val midnight = LocalDateTime(2025, 3, 12, 0, 0).toInstant(zone)

        assertEquals(midnight, nextClassBoundary(glance(now = at(23, 10))))
        assertEquals(midnight, nextClassBoundary(glance(now = at(8, 0), timeline = emptyList())))
    }

    @Test
    fun `times that don't parse are skipped`() {
        val broken = listOf(todayItem("", null), todayItem("25:00", "soon"), todayItem("21:00", null))

        assertEquals(at(21, 0), nextClassBoundary(glance(now = at(18, 22), timeline = broken)))
    }

    @Test
    fun `only a signed-in running class is ongoing`() {
        val running = nowClass(startsInMinutes = -30, happeningNow = true)
        val upcoming = nowClass(startsInMinutes = 38, happeningNow = false)

        assertEquals("20:40", runningClass(glance(now = at(19, 30), nowClass = running))?.endTime)
        assertNull(runningClass(glance(now = at(18, 22), nowClass = upcoming)))
        assertNull(runningClass(glance(now = at(19, 30), nowClass = running, signedIn = false)))
        assertNull(runningClass(glance(now = at(19, 30), nowClass = null)))
    }

    private fun at(
        hour: Int,
        minute: Int,
    ): Instant = LocalDateTime(today.year, today.month, today.day, hour, minute).toInstant(zone)

    private fun glance(
        now: Instant,
        timeline: List<OverviewTodayItem> = this.timeline,
        nowClass: OverviewNowClass? = null,
        signedIn: Boolean = true,
    ) = WatchGlance(
        signedIn = signedIn,
        now = now,
        timeZone = zone,
        today = today,
        nowClass = nowClass,
        timeline = timeline,
        unreadCount = 0,
        featuredMessage = null,
        finalStretch = null,
    )

    private fun todayItem(
        startTime: String,
        endTime: String?,
    ) = OverviewTodayItem(
        classId = "class-$startTime",
        offerId = "offer-1",
        code = "EXA854",
        title = "Cálculo III",
        startTime = startTime,
        endTime = endTime,
        roomLocation = "PA 204",
        topic = null,
        state = OverviewClassState.LATER,
    )

    private fun nowClass(
        startsInMinutes: Int,
        happeningNow: Boolean,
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
