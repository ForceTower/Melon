package dev.forcetower.melon.core.database.query

// `totalHours` is displayed in the UI as "créditos".
data class SemesterClassAggregate(
    val classCount: Int,
    val totalHours: Int,
)

// Space fields are null when the allocation has no space attached (e.g.
// online classes before the campus/modulo resolve).
data class SemesterAllocationRow(
    val allocationId: String,
    val classId: String,
    val offerId: String,
    val disciplineId: String,
    val disciplineCode: String,
    val disciplineName: String,
    val day: Int?,
    val startTime: String?,
    val endTime: String?,
    val spaceLocation: String?,
    val spaceCampus: String?,
    val spaceModulo: String?,
    val teacherName: String?,
)

// Not unique per (classId, date): the same class can have multiple lectures on
// a given day.
data class WeekLectureRow(
    val classId: String,
    val date: String,
    val subject: String?,
)

data class StudentDisciplineRow(
    val disciplineId: String,
    val offerId: String,
    val code: String,
    val name: String,
    val finalGrade: String?,
    val approved: Boolean?,
    val weightedAverage: Double?,
)

data class TodayLectureRow(
    val classId: String,
    val subject: String?,
)

// Heuristic until upstream exposes real evaluation dates.
data class UpcomingEvaluationRow(
    val date: String,
    val evaluationName: String?,
    val disciplineCode: String,
    val disciplineName: String,
)

// The platform id keys a reminder across sync's wipe-then-insert (row ids
// churn, the platform id survives).
data class UpcomingEvaluationDetailRow(
    val gradePlatformId: String,
    val date: String,
    val gradeName: String?,
    val evaluationName: String?,
    val disciplineId: String,
    val disciplineName: String,
)

data class AttendanceSummaryRow(
    val totalMissed: Int,
    val totalHours: Int,
)

data class SemesterHoursProgressRow(
    val totalHours: Int,
    val completedHours: Double,
)

// `situation` is the upstream attendance code; 0 means present.
data class RecentLectureRow(
    val date: String,
    val situation: Int,
)

data class UnreadMessageHeadRow(
    val senderName: String,
    val subject: String?,
    val content: String,
    val timestamp: String,
)

data class EnrolledDisciplineRow(
    val studentClassId: String,
    val classId: String,
    val classType: String,
    val groupName: String,
    val offerId: String,
    val semesterId: String,
    val disciplineHours: Int,
    val disciplineId: String,
    val disciplineCode: String,
    val disciplineName: String,
    val department: String?,
    val finalGrade: String?,
    val approved: Boolean?,
    // Upstream "Em prova final" marker. `finalGrade` is LIVE while the exam
    // is pending, so status classification must check this before any
    // grade-threshold fallback.
    val wentToFinals: Boolean,
    val missedClasses: Int?,
    val teacherName: String?,
)

// `value` and `weight` are strings upstream, parsed client-side. `date` is ISO
// yyyy-MM-dd. `gradePlatformId` is stable across the per-class replication
// that `applyDiscipline` performs on the backend, so consumers dedup on it to
// collapse multi-group disciplines' grades back to the single shared set.
data class PartialGradeRow(
    val gradeId: String,
    val gradePlatformId: String,
    val studentClassId: String,
    val name: String,
    val nameShort: String?,
    val ordinal: Int,
    val weight: String,
    val value: String?,
    val date: String?,
)

data class DisciplineDetailEnrollmentRow(
    val offerId: String,
    val semesterId: String,
    val disciplineId: String,
    val disciplineCode: String,
    val disciplineName: String,
    val disciplineHours: Int,
    val disciplineProgram: String?,
    val department: String?,
    val offerHours: Int?,
    val studentClassId: String,
    val classId: String,
    val classType: String,
    val groupName: String,
    val finalGrade: String?,
    val approved: Boolean?,
    // See EnrolledDisciplineRow — pending-finals marker, checked before any
    // finalGrade-based inference.
    val wentToFinals: Boolean,
    val missedClasses: Int?,
    val teacherName: String?,
)

data class DisciplineDetailGradeRow(
    val gradeId: String,
    val gradePlatformId: String,
    val studentClassId: String,
    val classId: String,
    val evaluationId: String,
    val evaluationName: String?,
    val evaluationPosition: Int,
    val gradeName: String,
    val gradeNameShort: String?,
    val ordinal: Int,
    val weight: String,
    val value: String?,
    val date: String?,
)

data class DisciplineDetailLectureRow(
    val lectureId: String,
    val classId: String,
    val ordinal: Int,
    val situation: Int,
    val date: String?,
    val subject: String?,
    val attachmentCount: Int,
)

data class DisciplineDetailMaterialRow(
    val materialId: String,
    val lectureId: String,
    val classId: String,
    val lectureDate: String?,
    val caption: String?,
    val url: String,
)
