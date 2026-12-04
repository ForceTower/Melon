package dev.forcetower.melon.feature.disciplines.domain.model

// Each list is pre-ordered the way the UI expects: groups by class type then
// name, grades by (evaluation.position, ordinal), lectures ascending by date,
// attachments newest-first. `lectures` carries the full lesson plan
// (placeholder rows filtered out); windowing around today is left to the UI
// via `isPast`/`isCurrent`.
data class DisciplineDetail(
    val offerId: String,
    val semesterId: String,
    val disciplineId: String,
    val code: String,
    val name: String,
    val department: String?,
    // Upstream `ementa`, stored under `Discipline.program`. Null when the
    // syllabus hasn't been synced / isn't set on the curriculum.
    val ementa: String?,
    val hours: Int,
    val missedHours: Int,
    val allowedMissedHours: Int,
    // LIVE while the Prova Final is pending — never infer a verdict from it.
    val finalGrade: Double?,
    val approved: Boolean?,
    // Upstream "Em prova final" marker on any of the offer's StudentClass rows.
    val wentToFinals: Boolean,
    val groups: List<DisciplineDetailGroup>,
    val sections: List<DisciplineDetailSection>,
    val lectures: List<DisciplineDetailLecture>,
    val attachments: List<DisciplineDetailAttachment>,
)

data class DisciplineDetailGroup(
    val classId: String,
    val code: String,
    // Upstream class.type code ("TEO"/"PRA"/"LAB" etc.).
    val kind: String,
    val teacherName: String?,
)

// Upstream exposes evaluations at the discipline level — the backend
// replicates them per class for schema reasons (see `applyDiscipline`), so the
// use case dedupes by the upstream grade id and emits a single section.
// `classId` / `groupName` stay null for the merged section so the UI renders
// it regardless of which group pill is selected.
data class DisciplineDetailSection(
    val classId: String?,
    val kind: String,
    val groupName: String?,
    val grades: List<DisciplineDetailGrade>,
)

// `gradeName` is the raw upstream grade name ("Prova Final" etc.) — the UI
// needs it verbatim to pull the final-exam row out of the regular list
// (name "Prova Final" + short "Adicional", never inferred from the value).
data class DisciplineDetailGrade(
    val evaluationId: String,
    val evaluationName: String?,
    val gradeName: String,
    val gradeNameShort: String?,
    val position: Int,
    val ordinal: Int,
    val weight: Double?,
    val value: Double?,
    val dateIso: String?,
)

// `situation` is the upstream attendance code (0 = present). `isPast` and
// `isCurrent` are classified by the use case against the injected `AppClock`.
data class DisciplineDetailLecture(
    val lectureId: String,
    val classId: String,
    val ordinal: Int,
    val situation: Int,
    val dateIso: String?,
    val subject: String?,
    val attachmentCount: Int,
    val isPast: Boolean,
    val isCurrent: Boolean,
)

data class DisciplineDetailAttachment(
    val materialId: String,
    val classId: String,
    // Null when the discipline runs a single group.
    val groupName: String?,
    // The upstream `description`.
    val caption: String?,
    val url: String,
    val lectureDateIso: String?,
)
