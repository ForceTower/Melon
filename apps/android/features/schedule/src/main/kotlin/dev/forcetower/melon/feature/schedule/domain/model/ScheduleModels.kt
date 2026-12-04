package dev.forcetower.melon.feature.schedule.domain.model

// A populated ScheduleWeek is emitted even when there is no active semester —
// `semesterId` simply goes null and the seven days come through empty so the
// view never has to special-case a null container.
data class ScheduleWeek(
    val semesterId: String?,
    val semesterCode: String?,
    val weekNumber: Int,
    val weekStartIso: String,
    val todayDayIndex: Int?,
    val days: List<ScheduleDay>,
)

// Mon(0)..Sun(6). `classes` is pre-sorted by startTime and only contains
// allocations that actually belong to this calendar day.
data class ScheduleDay(
    val dayIndex: Int,
    val dateIso: String,
    val classes: List<ScheduleClass>,
)

// `topic` on the inner `ScheduleClass` is always null here since lectures are
// recorded against an exact (classId, date) pair and the next class day
// usually hasn't been synced yet.
data class NextClassDay(
    val dateIso: String,
    val daysAway: Int,
    val first: ScheduleClass,
    // Sorted by startTime (`first` is also classes[0]).
    val classes: List<ScheduleClass>,
)

// `topic` is null when no lecture has been synced for that date yet.
// `disciplineId` is the catalog id (not the per-semester offer), which is
// what the Materiais shelf is keyed by.
data class ScheduleClass(
    val allocationId: String,
    val classId: String,
    val offerId: String,
    val disciplineId: String,
    val code: String,
    val title: String,
    val startTime: String,
    val endTime: String?,
    val teacherName: String?,
    val modulo: String?,
    val room: String?,
    val campus: String?,
    val topic: String?,
)
