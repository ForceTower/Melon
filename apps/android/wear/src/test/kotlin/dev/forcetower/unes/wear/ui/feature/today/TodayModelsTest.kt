package dev.forcetower.unes.wear.ui.feature.today

import dev.forcetower.melon.feature.overview.domain.model.OverviewActiveSemester
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlinx.datetime.LocalDate

internal class TodayModelsTest {
    @Test
    fun `an upcoming class counts down over its last two hours`() {
        val hero = nowClass(startsInMinutes = 38, happeningNow = false).toHero()

        assertEquals(38, hero.minutes)
        assertEquals(0.68f, hero.progress, 0.01f)
        assertEquals("19:00", hero.startTime)
        assertEquals("20:40", hero.endTime)
    }

    @Test
    fun `a class far away has an empty bar`() {
        val hero = nowClass(startsInMinutes = 2000, happeningNow = false).toHero()

        assertEquals(2000, hero.minutes)
        assertEquals(0f, hero.progress)
    }

    @Test
    fun `a running class shows what is left of it`() {
        val hero = nowClass(startsInMinutes = -62, happeningNow = true).toHero()

        assertEquals(38, hero.minutes)
        assertEquals(0.62f, hero.progress, 0.01f)
    }

    @Test
    fun `a running class without an end time has no countdown`() {
        val hero = nowClass(startsInMinutes = -10, happeningNow = true, endTime = null).toHero()

        assertNull(hero.minutes)
        assertEquals(0f, hero.progress)
    }

    @Test
    fun `the final stretch only shows inside its last thirty days`() {
        val semester = OverviewActiveSemester(code = "20251", startDate = "2024-11-04", endDate = "2025-04-03")

        assertEquals(FinalStretch(23, "2025.1"), finalStretchOf(semester, LocalDate(2025, 3, 11)))
        assertEquals(FinalStretch(0, "2025.1"), finalStretchOf(semester, LocalDate(2025, 4, 3)))
        assertNull(finalStretchOf(semester, LocalDate(2025, 3, 3)))
        assertNull(finalStretchOf(semester, LocalDate(2025, 4, 4)))
        assertNull(finalStretchOf(null, LocalDate(2025, 3, 11)))
    }

    private fun nowClass(
        startsInMinutes: Int,
        happeningNow: Boolean,
        endTime: String? = "20:40:00",
    ) = OverviewNowClass(
        offerId = "offer-1",
        code = "EXA854",
        title = "Cálculo III",
        teacherName = null,
        roomLocation = "PA 204",
        startTime = "19:00:00",
        endTime = endTime,
        startsInMinutes = startsInMinutes,
        topic = null,
        isHappeningNow = happeningNow,
    )
}
