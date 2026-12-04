package dev.forcetower.unes.ui.feature.schedule

import androidx.compose.ui.graphics.Color

internal data class ScheduleClass(
    val start: String,
    val end: String,
    val code: String,
    val title: String,
    val prof: String,
    val color: Color,
    val modulo: String?,
    val room: String?,
    val campus: String?,
    val topic: String?,
    // DisciplineOffer id; null only for pre-sync / fixture rows.
    val offerId: String? = null,
    // Catalog Discipline id — what the Materiais shelf is keyed by; null only
    // for pre-sync / fixture rows.
    val disciplineId: String? = null,
)

internal val ScheduleClass.startMin: Int get() = scheduleToMin(start)
internal val ScheduleClass.endMin: Int get() = scheduleToMin(end)
internal val ScheduleClass.durationMin: Int get() = endMin - startMin

internal fun scheduleToMin(t: String): Int {
    val parts = t.split(":")
    if (parts.size != 2) return 0
    val h = parts[0].toIntOrNull() ?: 0
    val m = parts[1].toIntOrNull() ?: 0
    return h * 60 + m
}
