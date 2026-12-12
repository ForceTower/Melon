package dev.forcetower.unes.wear.ui.feature.discipline

import dev.forcetower.melon.core.common.parseHhMm
import dev.forcetower.melon.feature.disciplines.domain.model.DisciplineDetail
import dev.forcetower.melon.feature.disciplines.domain.model.DisciplineDetailGrade
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleWeek
import dev.forcetower.unes.wear.ui.format.NearDay
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.format.parseDate
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.plus

internal data class DisciplineUi(
    val code: String,
    val name: String,
    val teacherName: String?,
    val nextClass: NextClass?,
    // Weighted mean of the released grades; null until one lands.
    val partialAverage: Double?,
    val releasedCount: Int,
    val grades: List<GradeUi>,
    val missedHours: Int,
    val allowedMissedHours: Int,
) {
    val absenceRisk: AbsenceRisk get() = AbsenceRisk.of(missedHours, allowedMissedHours)
}

internal data class NextClass(
    val date: LocalDate,
    val isToday: Boolean,
    val startTime: String,
    val location: String?,
)

internal data class GradeUi(
    val key: String,
    val tag: String,
    val title: String,
    val day: NearDay?,
    val value: Double?,
)

internal enum class AbsenceRisk {
    Ok,
    Warn,
    Bad,
    ;

    companion object {
        fun of(
            missed: Int,
            allowed: Int,
        ): AbsenceRisk {
            if (allowed <= 0) return if (missed > 0) Bad else Ok
            val used = missed.toFloat() / allowed
            return when {
                used < 0.5f -> Ok
                used < 0.8f -> Warn
                else -> Bad
            }
        }
    }
}

internal fun DisciplineDetail.toUi(
    week: ScheduleWeek?,
    now: LocalDateTime,
): DisciplineUi {
    val grades = sections.flatMap { it.grades }.sortedWith(compareBy({ it.position }, { it.ordinal }))
    return DisciplineUi(
        code = code,
        name = name,
        teacherName = groups.firstNotNullOfOrNull { it.teacherName?.takeIf(String::isNotBlank) },
        nextClass = nextClassOf(week, offerId, now),
        partialAverage = partialAverage(grades),
        releasedCount = grades.count { it.value != null },
        grades = grades.map { it.toUi(now.date) },
        missedHours = missedHours,
        allowedMissedHours = allowedMissedHours,
    )
}

// The Prova Final replaces the partial mean instead of averaging into it.
private const val FINAL_EXAM_NAME = "Prova Final"

internal fun partialAverage(grades: List<DisciplineDetailGrade>): Double? {
    val released = grades.filter { it.value != null && it.gradeName != FINAL_EXAM_NAME }
    if (released.isEmpty()) return null
    val weights = released.map { it.weight?.takeIf { weight -> weight > 0 } ?: 1.0 }
    return released.zip(weights).sumOf { (grade, weight) -> (grade.value ?: 0.0) * weight } / weights.sum()
}

// The offer's next meeting: later this week, or its first slot again next week.
internal fun nextClassOf(
    week: ScheduleWeek?,
    offerId: String,
    now: LocalDateTime,
): NextClass? {
    val slots = week?.days.orEmpty().flatMap { day ->
        val date = parseDate(day.dateIso) ?: return@flatMap emptyList()
        day.classes.filter { it.offerId == offerId }.map { date to it }
    }
    if (slots.isEmpty()) return null
    val minuteOfDay = now.hour * 60 + now.minute
    val upcoming = slots.firstOrNull { (date, scheduled) ->
        date > now.date ||
            (date == now.date && (parseHhMm(scheduled.endTime ?: scheduled.startTime) ?: 0) > minuteOfDay)
    }
    val (date, scheduled) = upcoming ?: slots.first().let { (date, scheduled) ->
        date.plus(7, DateTimeUnit.DAY) to scheduled
    }
    return NextClass(
        date = date,
        isToday = date == now.date,
        startTime = WearFormat.clock(scheduled.startTime),
        location = listOfNotNull(
            scheduled.modulo?.takeIf(String::isNotBlank),
            scheduled.room?.takeIf(String::isNotBlank),
        ).joinToString(" · ").takeIf(String::isNotEmpty),
    )
}

private const val TAG_MAX_LENGTH = 3

private fun DisciplineDetailGrade.toUi(today: LocalDate) =
    GradeUi(
        key = "$evaluationId-$ordinal",
        tag = (gradeNameShort?.takeIf(String::isNotBlank) ?: gradeName).take(TAG_MAX_LENGTH).uppercase(),
        title = gradeName,
        day = parseDate(dateIso)?.let { NearDay.of(it, today) },
        value = value,
    )
