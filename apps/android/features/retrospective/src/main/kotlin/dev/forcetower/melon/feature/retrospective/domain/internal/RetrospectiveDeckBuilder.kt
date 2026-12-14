package dev.forcetower.melon.feature.retrospective.domain.internal

import dev.forcetower.melon.core.common.coefficientGrade
import dev.forcetower.melon.core.database.entity.SemesterEntity
import dev.forcetower.melon.core.database.query.EnrolledDisciplineRow
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectiveDeck
import kotlin.math.roundToInt
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.plus

// Teachers get a week after the semester ends to post grades, so the window
// only opens once that buffer has passed, and closes a week later: a moment,
// not a season. Both edges are whole days.
internal const val RETROSPECTIVE_OPENS_AFTER_DAYS = 7
internal const val RETROSPECTIVE_CLOSES_AFTER_DAYS = 14

// One discipline of a semester, its group rows (theory + practice) merged.
internal data class SemesterDiscipline(
    val name: String,
    val hours: Int,
    val missedHours: Int,
    val finalGrade: Double?,
    val approved: Boolean?,
    val wentToFinals: Boolean,
)

internal data class CoefficientCheckpoint(
    val semesterId: String,
    val value: Double,
)

// The newest semester that has ended, when today is inside its window and at
// least half its results are decided — a story of pending grades isn't worth
// telling.
internal fun retrospectiveWindowCode(
    semesters: List<SemesterEntity>,
    enrollments: List<EnrolledDisciplineRow>,
    today: LocalDate,
): String? {
    val (semester, end) = latestEndedSemester(semesters, today) ?: return null
    val opens = end.plus(RETROSPECTIVE_OPENS_AFTER_DAYS, DateTimeUnit.DAY)
    val closes = end.plus(RETROSPECTIVE_CLOSES_AFTER_DAYS, DateTimeUnit.DAY)
    if (today < opens || today > closes) return null

    val disciplines = semesterDisciplines(semester.id, enrollments)
    val decided = disciplines.count { it.approved != null }
    if (disciplines.isEmpty() || decided * 2 < disciplines.size) return null
    return semester.code
}

internal fun latestEndedSemester(
    semesters: List<SemesterEntity>,
    today: LocalDate,
): Pair<SemesterEntity, LocalDate>? =
    semesters
        .mapNotNull { semester -> semester.endDay()?.let { semester to it } }
        .filter { (_, end) -> end < today }
        .maxByOrNull { (_, end) -> end }

internal fun buildRetrospectiveDeck(
    semesterCode: String,
    semesters: List<SemesterEntity>,
    enrollments: List<EnrolledDisciplineRow>,
): RetrospectiveDeck? {
    val semester = semesters.firstOrNull { it.code == semesterCode } ?: return null
    val disciplines = semesterDisciplines(semester.id, enrollments)
    if (disciplines.isEmpty()) return null

    val totalHours = disciplines.sumOf { it.hours }
    val missedHours = disciplines.sumOf { it.missedHours }
    val graded = disciplines.filter { it.finalGrade != null }
    // The CR movement belongs to the recapped semester's own program, not to
    // a blend of every program the student has been in.
    val checkpoints = coefficientCheckpoints(semesters, enrollments, semester.track)

    return RetrospectiveDeck(
        semesterCode = semesterCode,
        semesterLabel = semesterLabel(semesterCode),
        nextLabel = nextSemesterLabel(semesterCode),
        glance = RetrospectiveDeck.Glance(disciplines = disciplines.size, classHours = totalHours),
        grades = grades(graded),
        attendance = attendance(totalHours, missedHours),
        victory = victory(graded),
        score = score(checkpoints, semester.id),
        failures = disciplines.filter { it.approved == false }.map { it.name },
    )
}

// "20261" → "2026.1"; codes outside the pattern pass through unchanged.
internal fun semesterLabel(code: String): String = if (code.isSemesterCode()) "${code.take(4)}.${code.last()}" else code

// "20261" → "2026.2", "20252" → "2026.1".
internal fun nextSemesterLabel(code: String): String {
    if (!code.isSemesterCode()) return code
    val year = code.take(4).toInt()
    return if (code.last() == '1') "$year.2" else "${year + 1}.1"
}

// Rows are grouped per discipline. Theory groups ("T01") sort ahead of
// practice ("T01P01"), so the first non-null picks land on the main group;
// absences are replicated per group row, so they're picked, never summed.
internal fun semesterDisciplines(
    semesterId: String,
    enrollments: List<EnrolledDisciplineRow>,
): List<SemesterDiscipline> =
    enrollments
        .filter { it.semesterId == semesterId }
        .groupBy { it.disciplineId }
        .values
        .map { rows ->
            val ordered = rows.sortedWith(compareBy({ it.groupName }, { it.studentClassId }))
            SemesterDiscipline(
                name = ordered.first().disciplineName,
                hours = ordered.first().disciplineHours,
                missedHours = ordered.firstNotNullOfOrNull { it.missedClasses } ?: 0,
                finalGrade = ordered.firstNotNullOfOrNull { it.finalGrade.toGrade() },
                approved = ordered.firstNotNullOfOrNull { it.approved },
                wentToFinals = ordered.any { it.wentToFinals },
            )
        }.sortedBy { it.name.lowercase() }

// One program's CR after each of its semesters that closed anything, oldest
// first. Same math as `CalculateOverallScoreUseCase`, keyed by semester so the
// deck can read the before/after around one of them.
internal fun coefficientCheckpoints(
    semesters: List<SemesterEntity>,
    enrollments: List<EnrolledDisciplineRow>,
    track: String?,
): List<CoefficientCheckpoint> {
    val closedBySemester = enrollments
        .groupBy { it.offerId }
        .values
        .mapNotNull(::closedContribution)
        .groupBy { it.semesterId }

    var weightedSum = 0.0
    var weightSum = 0.0
    return buildList {
        for (semester in semesters.filter { it.track == track }.sortedWith(compareBy({ it.startDate }, { it.code }))) {
            val closed = closedBySemester[semester.id] ?: continue
            for (contribution in closed) {
                weightedSum += contribution.grade * contribution.hours
                weightSum += contribution.hours
            }
            add(CoefficientCheckpoint(semesterId = semester.id, value = weightedSum / weightSum))
        }
    }
}

private data class Contribution(
    val semesterId: String,
    val grade: Double,
    val hours: Int,
)

private fun closedContribution(offerRows: List<EnrolledDisciplineRow>): Contribution? {
    val head = offerRows.first()
    if (head.disciplineHours <= 0) return null
    val grade = coefficientGrade(
        mean = offerRows.firstNotNullOfOrNull { it.finalGrade.toGrade() },
        approved = offerRows.firstNotNullOfOrNull { it.approved },
    ) ?: return null
    return Contribution(semesterId = head.semesterId, grade = grade, hours = head.disciplineHours)
}

private fun grades(graded: List<SemesterDiscipline>): RetrospectiveDeck.Grades? {
    val best = graded.maxByOrNull { it.finalGrade ?: 0.0 } ?: return null
    val bestGrade = best.finalGrade ?: return null
    val weighted = graded.filter { it.hours > 0 }
    val weightedHours = weighted.sumOf { it.hours }
    val media = if (weightedHours > 0) {
        weighted.sumOf { (it.finalGrade ?: 0.0) * it.hours } / weightedHours
    } else {
        graded.mapNotNull { it.finalGrade }.average()
    }
    return RetrospectiveDeck.Grades(media = media, bestGrade = bestGrade, bestDiscipline = best.name)
}

private fun attendance(
    totalHours: Int,
    missedHours: Int,
): RetrospectiveDeck.Attendance? {
    if (totalHours <= 0) return null
    val percent = (100.0 * (totalHours - missedHours) / totalHours).roundToInt().coerceIn(0, 100)
    return RetrospectiveDeck.Attendance(percent = percent, missedHours = missedHours)
}

// Ties, and a semester with no finals, resolve to the lowest passing grade —
// the one that made the student sweat.
private fun victory(graded: List<SemesterDiscipline>): RetrospectiveDeck.Victory? {
    val approved = graded.filter { it.approved == true }
    val pick = approved.filter { it.wentToFinals }.minByOrNull { it.finalGrade ?: Double.MAX_VALUE }
        ?: approved.minByOrNull { it.finalGrade ?: Double.MAX_VALUE }
        ?: return null
    val grade = pick.finalGrade ?: return null
    return RetrospectiveDeck.Victory(discipline = pick.name, grade = grade, viaFinal = pick.wentToFinals)
}

private fun score(
    checkpoints: List<CoefficientCheckpoint>,
    semesterId: String,
): RetrospectiveDeck.ScoreCard? {
    val index = checkpoints.indexOfFirst { it.semesterId == semesterId }
    if (index < 0) return null
    return RetrospectiveDeck.ScoreCard(
        value = checkpoints[index].value,
        previous = checkpoints.getOrNull(index - 1)?.value,
        series = checkpoints.subList(maxOf(0, index - 4), index + 1).map { it.value },
    )
}

private fun SemesterEntity.endDay(): LocalDate? = runCatching { LocalDate.parse(endDate.take(10)) }.getOrNull()

private fun String?.toGrade(): Double? = this?.replace(",", ".")?.toDoubleOrNull()

private fun String.isSemesterCode(): Boolean = length == 5 && all { it.isDigit() }
