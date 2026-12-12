package dev.forcetower.melon.feature.overview.domain.model

data class OverviewHeader(
    val userName: String,
    val avatarUrl: String?,
)

// `startsInMinutes` is signed: negative means the class is already running;
// zero/positive is time until it starts.
data class OverviewNowClass(
    val offerId: String,
    val code: String,
    val title: String,
    val teacherName: String?,
    val roomLocation: String?,
    val startTime: String,
    val endTime: String?,
    val startsInMinutes: Int,
    val topic: String?,
    val isHappeningNow: Boolean,
)

enum class OverviewClassState { DONE, NOW, NEXT, LATER }

data class OverviewTodayItem(
    val classId: String,
    val offerId: String,
    val code: String,
    val title: String,
    val startTime: String,
    val endTime: String?,
    val roomLocation: String?,
    val topic: String?,
    val state: OverviewClassState,
)

data class OverviewTomorrowPreview(
    val code: String,
    val title: String,
    val startTime: String,
    val roomLocation: String?,
    val extraCount: Int,
)

data class OverviewDiscipline(
    val disciplineId: String,
    // DisciplineOffer id, carried from the list so tapping a card can seed
    // the detail screen directly.
    val offerId: String,
    val code: String,
    val title: String,
    // "—" when no grade has landed, "X,Y" once one has (partial or final).
    val gradeLabel: String,
    val status: OverviewDisciplineStatus,
    val semesterCode: String,
)

enum class OverviewDisciplineStatus { PARCIAL, FINAL, APROVADO, REPROVADO }

// Each tile emits on its own flow so the UI reacts independently instead of
// forcing one mega-aggregate to refresh together.

data class OverviewMessagesTile(
    val unreadCount: Int,
    val lastSender: String?,
    val lastPreview: String?,
    // ISO timestamp; null only when the inbox is empty.
    val lastTimestamp: String?,
)

data class OverviewNextTestTile(
    val label: String,
    val disciplineName: String,
    val date: String,
    val daysUntil: Int,
)

// `key` stays stable across sync's wipe-then-insert (discipline + platform
// grade id), so a re-sync maps onto the same reminder instead of duplicating it.
data class OverviewEvaluationReminder(
    val key: String,
    val label: String,
    val disciplineName: String,
    // ISO yyyy-MM-dd — the evaluation day; reminders fire the evening before.
    val date: String,
)

data class OverviewAttendanceTile(
    // 0..100, rounded. Null when the semester has no hours tracked yet.
    val percentage: Int?,
    val lastDays: List<Boolean>,
    val allowedAbsences: Int,
    val periodDays: Int,
)

// Emitted as null when the active semester has no graded rows yet, so the
// tile falls back to its "em breve" empty state.
data class OverviewGradeTile(
    val cr: Double,
    val crDelta: Double?,
    val comparisonSemesterCode: String?,
)

// Dates are ISO yyyy-MM-dd.
data class OverviewActiveSemester(
    val code: String,
    val startDate: String,
    val endDate: String,
)
