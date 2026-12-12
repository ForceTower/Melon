package dev.forcetower.unes.wear.ui.feature.week

import dev.forcetower.melon.feature.schedule.domain.model.ScheduleClass
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleDay
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleWeek
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.datetime.LocalDate

internal class WeekModelsTest {
    @Test
    fun `an empty Sunday is left out and an empty Saturday stays`() {
        val days = week(classesOn = mapOf(1 to listOf(scheduled("EXA806", "10:00:00", "11:40:00")))).toWeekDays()

        assertEquals(6, days.size)
        assertEquals(LocalDate(2025, 3, 15), days.last().date)
        assertEquals(emptyList(), days.last().classCodes)
    }

    @Test
    fun `a Sunday with a class shows`() {
        val days = week(classesOn = mapOf(6 to listOf(scheduled("EXA806", "08:00:00", "09:40:00")))).toWeekDays()

        assertEquals(7, days.size)
        assertEquals(listOf("EXA806"), days.last().classCodes)
    }

    @Test
    fun `a day summarises its first start, its last end and which day is today`() {
        val tuesday = week(
            classesOn = mapOf(
                1 to listOf(
                    scheduled("EXA806", "10:00:00", "11:40:00"),
                    scheduled("EXA854", "19:00:00", "20:40:00"),
                    scheduled("EXA870", "21:00:00", null),
                ),
            ),
        ).toWeekDays()[1]

        assertEquals(true, tuesday.isToday)
        assertEquals(listOf("EXA806", "EXA854", "EXA870"), tuesday.classCodes)
        assertEquals("10:00", tuesday.firstStart)
        assertEquals("21:00", tuesday.lastEnd)
    }

    private fun week(classesOn: Map<Int, List<ScheduleClass>>) =
        ScheduleWeek(
            semesterId = "semester",
            semesterCode = "20251",
            weekNumber = 18,
            weekStartIso = "2025-03-10",
            todayDayIndex = 1,
            days = (0..6).map { index ->
                ScheduleDay(
                    dayIndex = index,
                    dateIso = LocalDate(2025, 3, 10 + index).toString(),
                    classes = classesOn[index].orEmpty(),
                )
            },
        )

    private fun scheduled(
        code: String,
        startTime: String,
        endTime: String?,
    ) = ScheduleClass(
        allocationId = "$code-$startTime",
        classId = code,
        offerId = code,
        disciplineId = code,
        code = code,
        title = code,
        startTime = startTime,
        endTime = endTime,
        teacherName = null,
        modulo = null,
        room = null,
        campus = null,
        topic = null,
    )
}
