package dev.forcetower.unes.wear.ui.feature.today

import dev.forcetower.melon.core.common.parseHhMm
import dev.forcetower.melon.feature.overview.domain.model.OverviewActiveSemester
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.unes.wear.ui.components.ClassRowState
import dev.forcetower.unes.wear.ui.components.ClassRowUi
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.format.parseDate
import kotlinx.datetime.LocalDate
import kotlinx.datetime.daysUntil

internal data class TodayHero(
    val offerId: String,
    val title: String,
    val startTime: String,
    val endTime: String?,
    val room: String?,
    val happeningNow: Boolean,
    // Until it starts, or until it ends while it is running. Null when a running class has no end time.
    val minutes: Int?,
    val progress: Float,
)

// The bar fills over the two hours before a class, then over the class itself.
private const val COUNTDOWN_WINDOW_MINUTES = 120

internal fun OverviewNowClass.toHero(): TodayHero {
    val start = parseHhMm(startTime)
    val end = parseHhMm(endTime)
    val duration = if (start != null && end != null && end > start) end - start else null
    val elapsed = -startsInMinutes
    return TodayHero(
        offerId = offerId,
        title = title,
        startTime = WearFormat.clock(startTime),
        endTime = endTime?.let(WearFormat::clock),
        room = roomLocation?.takeIf(String::isNotBlank),
        happeningNow = isHappeningNow,
        minutes = if (isHappeningNow) duration?.let { (it - elapsed).coerceAtLeast(0) } else startsInMinutes,
        progress = if (isHappeningNow) {
            duration?.let { elapsed.toFloat() / it } ?: 0f
        } else {
            1f - startsInMinutes.toFloat() / COUNTDOWN_WINDOW_MINUTES
        }.coerceIn(0f, 1f),
    )
}

internal fun OverviewTodayItem.toClassRow(): ClassRowUi =
    ClassRowUi(
        key = "$classId-$startTime",
        offerId = offerId,
        code = code,
        title = title,
        startTime = startTime,
        room = roomLocation?.takeIf(String::isNotBlank),
        state = when (state) {
            OverviewClassState.DONE -> ClassRowState.Done
            OverviewClassState.NOW -> ClassRowState.Now
            OverviewClassState.NEXT -> ClassRowState.Next
            OverviewClassState.LATER -> ClassRowState.Later
        },
    )

internal data class FinalStretch(
    val daysLeft: Int,
    val semesterLabel: String,
)

// Keeps a freshly started semester from advertising 130+ days as "Reta final".
private const val FINAL_STRETCH_WINDOW_DAYS = 30

internal fun finalStretchOf(
    semester: OverviewActiveSemester?,
    today: LocalDate?,
): FinalStretch? {
    val end = parseDate(semester?.endDate) ?: return null
    val daysLeft = today?.daysUntil(end) ?: return null
    if (daysLeft !in 0..FINAL_STRETCH_WINDOW_DAYS) return null
    return FinalStretch(daysLeft = daysLeft, semesterLabel = WearFormat.semesterCode(semester?.code.orEmpty()))
}
