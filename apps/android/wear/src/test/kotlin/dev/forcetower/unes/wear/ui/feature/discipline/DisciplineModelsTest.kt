package dev.forcetower.unes.wear.ui.feature.discipline

import dev.forcetower.melon.feature.disciplines.domain.model.DisciplineDetailGrade
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleClass
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleDay
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleWeek
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime

internal class DisciplineModelsTest {
    @Test
    fun `the partial average weighs released grades and skips pending ones`() {
        val grades = listOf(
            grade("Prova 1", value = 7.0, weight = 2.0),
            grade("Listas", value = 10.0, weight = 1.0),
            grade("Prova 2", value = null, weight = 2.0),
        )

        assertEquals(8.0, partialAverage(grades)!!, 1e-9)
    }

    @Test
    fun `grades without a weight count the same`() {
        val grades = listOf(grade("Prova 1", value = 7.5), grade("Listas", value = 8.0))

        assertEquals(7.75, partialAverage(grades)!!, 1e-9)
    }

    @Test
    fun `the final exam never averages into the partial mean`() {
        val grades = listOf(grade("Prova 1", value = 4.0), grade("Prova Final", value = 9.0))

        assertEquals(4.0, partialAverage(grades)!!, 1e-9)
        assertNull(partialAverage(listOf(grade("Prova 1", value = null))))
    }

    @Test
    fun `the next class is today's until it ends`() {
        val next = nextClassOf(week(), "calc", at(day = 11, hour = 19, minute = 30))

        assertEquals(LocalDate(2025, 3, 11), next?.date)
        assertEquals(true, next?.isToday)
        assertEquals("19:00", next?.startTime)
        assertEquals("Módulo 2 · PA 204", next?.location)
    }

    @Test
    fun `once today's class is over the next one is later in the week`() {
        val next = nextClassOf(week(), "calc", at(day = 11, hour = 20, minute = 40))

        assertEquals(LocalDate(2025, 3, 13), next?.date)
        assertEquals(false, next?.isToday)
    }

    @Test
    fun `after the week's last class the first slot comes around again`() {
        val next = nextClassOf(week(), "calc", at(day = 14, hour = 8, minute = 0))

        assertEquals(LocalDate(2025, 3, 18), next?.date)
    }

    @Test
    fun `an offer without classes this week has no next class`() {
        assertNull(nextClassOf(week(), "physics", at(day = 11, hour = 8, minute = 0)))
        assertNull(nextClassOf(null, "calc", at(day = 11, hour = 8, minute = 0)))
    }

    @Test
    fun `absence risk follows how much of the allowance is used`() {
        assertEquals(AbsenceRisk.Ok, AbsenceRisk.of(missed = 2, allowed = 15))
        assertEquals(AbsenceRisk.Warn, AbsenceRisk.of(missed = 8, allowed = 15))
        assertEquals(AbsenceRisk.Bad, AbsenceRisk.of(missed = 12, allowed = 15))
        assertEquals(AbsenceRisk.Ok, AbsenceRisk.of(missed = 0, allowed = 0))
        assertEquals(AbsenceRisk.Bad, AbsenceRisk.of(missed = 1, allowed = 0))
    }

    private fun at(
        day: Int,
        hour: Int,
        minute: Int,
    ) = LocalDateTime(2025, 3, day, hour, minute)

    // Monday 10 to Sunday 16 March 2025, with Cálculo on Tuesday and Thursday at 19:00.
    private fun week() =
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
                    classes = if (index == 1 || index == 3) listOf(calculus(index)) else emptyList(),
                )
            },
        )

    private fun calculus(dayIndex: Int) =
        ScheduleClass(
            allocationId = "allocation-$dayIndex",
            classId = "class",
            offerId = "calc",
            disciplineId = "discipline",
            code = "EXA854",
            title = "Cálculo III",
            startTime = "19:00:00",
            endTime = "20:40:00",
            teacherName = null,
            modulo = "Módulo 2",
            room = "PA 204",
            campus = null,
            topic = null,
        )

    private fun grade(
        name: String,
        value: Double?,
        weight: Double? = null,
    ) = DisciplineDetailGrade(
        evaluationId = name,
        evaluationName = null,
        gradeName = name,
        gradeNameShort = null,
        position = 0,
        ordinal = 0,
        weight = weight,
        value = value,
        dateIso = null,
    )
}
