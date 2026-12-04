package dev.forcetower.melon.feature.disciplines.domain.model

data class DisciplinesListState(
    val current: SemesterDisciplines?,
    val past: List<SemesterDisciplines>,
    val pending: List<PendingSemester>,
)

data class SemesterDisciplines(
    val semesterId: String,
    val semesterCode: String,
    // Null is the undergrad calendar. The Histórico filters by it so a
    // mestrado's semesters don't sit interleaved with the graduação's.
    val track: String?,
    val disciplines: List<DisciplineListItem>,
)

// One entry per (semester, discipline). Multiple StudentClass rows — when a
// discipline runs as e.g. theory + practice — are merged into a single item:
// hours come from the offer, falling back to the catalog (the catalog row
// keeps whichever value was synced last, so it can drift from a past
// semester's), absences are taken from any one row (replicated by
// `applyResult`), grades dedup by upstream id, teacher is the first non-null.
data class DisciplineListItem(
    val disciplineId: String,
    val offerId: String,
    val semesterId: String,
    val studentClassIds: List<String>,
    val code: String,
    val name: String,
    val department: String?,
    val teacherName: String?,
    val hours: Int,
    val missedHours: Int,
    val allowedMissedHours: Int,
    // Weighted mean of released grades, null when nothing is released.
    val partialAverage: Double?,
    // LIVE while the Prova Final is pending — never infer a verdict from it alone.
    val finalGrade: Double?,
    val approved: Boolean?,
    // Upstream "Em prova final" marker on any of the offer's StudentClass rows.
    val wentToFinals: Boolean,
    val status: DisciplineStatusKind,
    // "Te · Pr" when the discipline has more than one group (class type);
    // null when the student is enrolled in a single group.
    val groupsLabel: String?,
    // In natural semester order (by ordinal).
    val grades: List<ListGradeEntry>,
)

data class ListGradeEntry(
    val name: String,
    val nameShort: String?,
    // ISO yyyy-MM-dd; null when upstream hasn't scheduled it yet.
    val date: String?,
    // Null when unreleased or blank.
    val value: Double?,
    // Null when upstream sent a malformed value.
    val weight: Double?,
)

enum class DisciplineStatusKind {
    // No grade released yet. Still ongoing.
    PENDING,

    // Some grades released, partial average above the warning threshold.
    ONGOING,

    // Some grades released, partial average below the pass threshold.
    LOW,

    APROVADO,
    REPROVADO,

    // Final grade released but not yet at pass/fail cutoff — student is in
    // the final-exam window.
    FINAL,
}

data class PendingSemester(
    val semesterId: String,
    val semesterCode: String,
    val track: String?,
)
