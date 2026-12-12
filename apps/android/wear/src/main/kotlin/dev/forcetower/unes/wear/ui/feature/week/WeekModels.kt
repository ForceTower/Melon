package dev.forcetower.unes.wear.ui.feature.week

import dev.forcetower.melon.core.common.parseHhMm
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleWeek
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.format.parseDate
import kotlinx.datetime.LocalDate

internal data class WeekDayUi(
    val dateIso: String,
    val date: LocalDate,
    val isToday: Boolean,
    // One discipline code per class, in start order.
    val classCodes: List<String>,
    val firstStart: String?,
    val lastEnd: String?,
)

private const val SUNDAY_INDEX = 6

// Monday to Saturday always show; Sunday only when something is scheduled on it.
internal fun ScheduleWeek.toWeekDays(): List<WeekDayUi> =
    days.mapNotNull { day ->
        if (day.dayIndex == SUNDAY_INDEX && day.classes.isEmpty()) return@mapNotNull null
        val date = parseDate(day.dateIso) ?: return@mapNotNull null
        WeekDayUi(
            dateIso = day.dateIso,
            date = date,
            isToday = day.dayIndex == todayDayIndex,
            classCodes = day.classes.map { it.code },
            firstStart = day.classes.firstOrNull()?.startTime?.let(WearFormat::clock),
            lastEnd = day.classes
                .maxByOrNull { parseHhMm(it.endTime ?: it.startTime) ?: 0 }
                ?.let { WearFormat.clock(it.endTime ?: it.startTime) },
        )
    }
