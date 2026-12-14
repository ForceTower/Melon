package dev.forcetower.melon.feature.retrospective.domain.model

// One closed semester, distilled. Everything comes from the local mirror; the
// turma percentile is merged in afterwards from the one live endpoint and
// stays null offline.
data class RetrospectiveDeck(
    val semesterCode: String,
    // "2026.1"
    val semesterLabel: String,
    // "2026.2"
    val nextLabel: String,
    val glance: Glance,
    val grades: Grades?,
    val attendance: Attendance?,
    val victory: Victory?,
    val score: ScoreCard?,
    // Names of the disciplines the student failed.
    val failures: List<String>,
    val turma: Turma? = null,
) {
    enum class Profile { Freshman, Struggled, Veteran }

    data class Glance(
        val disciplines: Int,
        val classHours: Int,
    )

    // `media` is the hours-weighted mean of the semester's final grades.
    data class Grades(
        val media: Double,
        val bestGrade: Double,
        val bestDiscipline: String,
    )

    // `percent` is 0–100, from class hours attended over the total.
    data class Attendance(
        val percent: Int,
        val missedHours: Int,
    )

    // The approved discipline that demanded the most: a survived Prova Final
    // outranks everything, then the lowest passing grade.
    data class Victory(
        val discipline: String,
        val grade: Double,
        val viaFinal: Boolean,
    )

    // `series` is the CR after each recent semester, oldest first, this one last.
    data class ScoreCard(
        val value: Double,
        val previous: Double?,
        val series: List<Double>,
    ) {
        val delta: Double? get() = previous?.let { value - it }
        val isFirst: Boolean get() = previous == null
        val isDown: Boolean get() = (delta ?: 0.0) < -0.005
    }

    data class Turma(
        val discipline: String,
        val percentile: Int,
        val cohortSize: Int,
    )

    val profile: Profile
        get() = when {
            score?.isFirst ?: true -> Profile.Freshman
            failures.isNotEmpty() -> Profile.Struggled
            else -> Profile.Veteran
        }

    // Keeps the single best rank: the story tells one turma brag, not a table.
    fun merging(percentiles: List<RetrospectivePercentile>): RetrospectiveDeck {
        val best = percentiles
            .mapNotNull { row ->
                row.percentile?.let { Turma(discipline = row.name, percentile = it, cohortSize = row.cohortSize) }
            }.maxByOrNull { it.percentile }
        return copy(turma = best ?: turma)
    }
}

data class RetrospectivePercentile(
    val disciplineId: String,
    val name: String,
    val percentile: Int?,
    val cohortSize: Int,
)
