package dev.forcetower.unes.ui.feature.disciplines

import androidx.compose.ui.graphics.Color
import dev.forcetower.melon.feature.disciplines.domain.model.isFinalExam
import dev.forcetower.unes.designsystem.theme.MelonPaletteColors
import dev.forcetower.unes.ui.feature.overview.ColorFor

internal data class GradeEntry(
    val label: String,
    val title: String,
    // dd/MM/yyyy.
    val date: String?,
    val score: Double?,
    // Null when upstream doesn't set one (treated as equal weighting).
    val weight: Double? = null,
)

internal data class GradeSection(
    val name: String,
    val group: String? = null,
    val grades: List<GradeEntry>,
)

internal data class DisciplineGroup(
    val code: String,
    val kind: String,
    val prof: String,
)

// `past`/`isNext` are classified upstream by `ObserveDisciplineDetailUseCase`
// against real today, so the UI doesn't need its own clock.
internal data class ClassEntry(
    val date: String?,
    val title: String,
    val attachments: Int?,
    val past: Boolean,
    val isNext: Boolean = false,
    // 1-based. 0 when the source doesn't carry one.
    val ordinal: Int = 0,
    val group: String? = null,
)

internal enum class AttachmentKind {
    Pdf,
    Slides,
    Link,
    Notes,
    Other,
    ;

    val label: String
        get() = when (this) {
            Pdf -> "PDF"
            Slides -> "SLIDES"
            Link -> "LINK"
            Notes -> "NOTES"
            Other -> "FILE"
        }
}

internal data class Attachment(
    val name: String,
    val kind: AttachmentKind,
    val added: String,
    val group: String?,
    val url: String? = null,
)

internal data class Discipline(
    val code: String,
    val fullCode: String,
    val title: String,
    val dept: String,
    val prof: String,
    val color: Color,
    val hours: Int,
    val absences: Int,
    val allowedAbsences: Int,
    val sections: List<GradeSection>,
    val classes: List<ClassEntry> = emptyList(),
    val attachments: List<Attachment> = emptyList(),
    val ementa: String? = null,
    val groups: List<DisciplineGroup> = emptyList(),
    // LIVE while the Prova Final is pending (upstream publishes the partial
    // mean here during finals) — never infer a verdict from it alone.
    val finalGrade: Double? = null,
    // Authoritative pass/fail flag from upstream — set once the semester
    // closes (after finals).
    val approved: Boolean? = null,
    // Upstream "Em prova final" marker — the student is sitting (or sat) the Prova Final.
    val wentToFinals: Boolean = false,
    val storedPartialAverage: Double? = null,
    val finalExam: GradeEntry? = null,
    val disciplineId: String? = null,
    val offerId: String? = null,
    val semesterId: String? = null,
)

internal data class Semester(
    val id: String,
    val disciplines: List<Discipline> = emptyList(),
    val isDownloaded: Boolean = true,
    val estimatedCount: Int? = null,
    val dbSemesterId: String? = null,
    // Null is the graduação.
    val track: String? = null,
)

internal enum class AbsenceRisk { Ok, Warn, Risk }

internal data class DisciplineStatus(
    val key: Key,
    val label: String,
) {
    enum class Key { Approved, Ongoing, Low, Failed, Final, Pending }
}

internal data class NeededProjection(
    val required: Double,
    val pending: Int,
    val target: Double,
)

internal val Discipline.allGrades: List<GradeEntry>
    get() = sections.flatMap { it.grades }

internal val Discipline.partialAverage: Double?
    get() {
        storedPartialAverage?.let { return it }
        // `label` carries the short name ("Adicional"), `title` the full one.
        val released = allGrades.filter { it.score != null && !isFinalExam(it.title, it.label) }
        if (released.isEmpty()) return null
        val weightSum = released.sumOf { it.weight ?: 0.0 }
        if (released.all { (it.weight ?: 0.0) > 0.0 } && weightSum > 0.0) {
            return released.sumOf { it.score!! * it.weight!! } / weightSum
        }
        return released.sumOf { it.score!! } / released.size
    }

internal val Discipline.hasEqualWeights: Boolean
    get() {
        val weights = allGrades.mapNotNull { it.weight }
        return weights.isEmpty() || weights.distinct().size == 1
    }

// The upstream marker is authoritative; the pending final-exam row covers
// seeds/payloads that predate the flag. The detail mapper pulls that row into
// `finalExam`; list cards still carry it in `sections`.
internal val Discipline.isAwaitingFinal: Boolean
    get() {
        val exam = finalExam ?: allGrades.firstOrNull { isFinalExam(it.title, it.label) }
        return approved == null && (wentToFinals || (exam != null && exam.score == null))
    }

internal val Discipline.completedCount: Int
    get() = allGrades.count { it.score != null }

internal val Discipline.totalEvaluations: Int
    get() = allGrades.size

// Assumes equal weighting.
internal fun Discipline.needed(target: Double = 7.0): NeededProjection? {
    val grades = allGrades
    val done = grades.mapNotNull { it.score }
    val pending = grades.filter { it.score == null }
    if (done.isEmpty() || pending.isEmpty()) return null
    val sumDone = done.sum()
    val n = grades.size.toDouble()
    val required = (target * n - sumDone) / pending.size.toDouble()
    return NeededProjection(required = required, pending = pending.size, target = target)
}

internal val Discipline.absenceRisk: AbsenceRisk
    get() {
        if (allowedAbsences <= 0) return if (absences > 0) AbsenceRisk.Risk else AbsenceRisk.Ok
        val ratio = absences.toDouble() / allowedAbsences.toDouble()
        return when {
            ratio >= 0.75 -> AbsenceRisk.Risk
            ratio >= 0.50 -> AbsenceRisk.Warn
            else -> AbsenceRisk.Ok
        }
    }

internal val Discipline.status: DisciplineStatus
    get() {
        // Trust upstream's `approved` flag whenever it's set — the partial
        // mean alone can't tell us whether a student passed via the final
        // exam (typical 5–7 mean range), so falling back to a `>= 7` cutoff
        // misclassifies anyone who took finals.
        approved?.let {
            return if (it) {
                DisciplineStatus(DisciplineStatus.Key.Approved, "aprovado")
            } else {
                DisciplineStatus(DisciplineStatus.Key.Failed, "reprovado")
            }
        }
        // During finals upstream publishes finalGrade LIVE (it equals the
        // partial mean), so being in finals must win before any threshold
        // check — a 3,5 live value is not a failed verdict.
        if (isAwaitingFinal) {
            return DisciplineStatus(DisciplineStatus.Key.Final, "prova final")
        }
        val final = finalGrade
        if (final != null) {
            return when {
                final >= 7 -> DisciplineStatus(DisciplineStatus.Key.Approved, "aprovado")
                final >= 5 -> DisciplineStatus(DisciplineStatus.Key.Final, "prova final")
                else -> DisciplineStatus(DisciplineStatus.Key.Failed, "reprovado")
            }
        }
        val avg = partialAverage ?: return DisciplineStatus(DisciplineStatus.Key.Pending, "sem notas")
        return if (avg < 5.5) {
            DisciplineStatus(DisciplineStatus.Key.Low, "nota baixa")
        } else {
            DisciplineStatus(DisciplineStatus.Key.Ongoing, "em andamento")
        }
    }

internal val Discipline.hasMultipleGroups: Boolean
    get() = groups.size > 1

internal val Discipline.groupsShortLabel: String?
    get() {
        if (!hasMultipleGroups) return null
        return groups.joinToString(separator = " · ") { it.kind.take(2) }
    }

internal val Discipline.nextEvaluation: GradeEntry?
    get() = allGrades.firstOrNull { it.score == null && it.date != null }

// The use case emits one merged section with `group = null` so it stays
// visible across every pill.
internal fun Discipline.sectionsForGroup(groupCode: String?): List<GradeSection> {
    if (groupCode == null) return sections
    return sections.filter { it.group == groupCode || it.group == null }
}

internal fun Discipline.attachmentsForGroup(groupCode: String?): List<Attachment> {
    if (groupCode == null) return attachments
    return attachments.filter { it.group == groupCode || it.group == null }
}

internal fun Discipline.classesForGroup(groupCode: String?): List<ClassEntry> {
    if (groupCode == null) return classes
    return classes.filter { it.group == groupCode || it.group == null }
}

internal val Discipline.trend: Double?
    get() {
        val scores = allGrades.mapNotNull { it.score }
        if (scores.size < 2) return null
        return scores[scores.size - 1] - scores[scores.size - 2]
    }

// "20261" → "2026.1". Upstream semester codes come digit-glued.
internal fun formatSemesterCode(code: String): String {
    if (code.length == 5 && code.all { it.isDigit() }) {
        return "${code.take(4)}.${code.last()}"
    }
    return code
}

// Truncates instead of rounding so a 6,95 average shows as "6,9" — the university
// truncates displayed grades and rounding up would overstate the student's standing.
internal fun formatGrade(value: Double?): String {
    if (value == null) return "–"
    // +1e-6 guards against IEEE artifacts (8.7 * 10 == 86.999…) flooring a
    // clean tenth down.
    val tenths = kotlin.math.floor(value * 10 + 1e-6).toInt().coerceAtLeast(0)
    return "${tenths / 10},${tenths % 10}"
}

// The ViewModel emits Disciplines with `color = Unspecified` (palette colors
// need a Composable context).
internal fun Semester.tinted(palette: MelonPaletteColors): Semester =
    copy(disciplines = disciplines.map { it.tinted(palette) })

internal fun Discipline.tinted(palette: MelonPaletteColors): Discipline =
    copy(color = ColorFor.discipline(palette, code))

internal object DisciplineDateFormatting {
    // The disciplines module emits ISO "yyyy-MM-dd"; the UI reads "dd/MM/yyyy".
    fun ddMmYyyy(iso: String?): String? {
        if (iso == null || iso.length < 10) return null
        return "${iso.substring(8, 10)}/${iso.substring(5, 7)}/${iso.substring(0, 4)}"
    }

    fun ddMm(iso: String?): String? {
        if (iso == null || iso.length < 10) return null
        return "${iso.substring(8, 10)}/${iso.substring(5, 7)}"
    }
}
