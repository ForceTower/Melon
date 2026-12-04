package dev.forcetower.melon.feature.disciplines.domain.model

// A program is identified by the semester track: `null` is the regular
// undergrad calendar (2024.1, 2024.2, …), anything else is a program that runs
// its own calendar — pós-graduação, EAD, and the year-long health-course
// cycles all show up as tracked semesters (22.1RUE, 19.1PGM, 2023M).
data class ProgramScore(
    val track: String?,
    val value: Double,
    // `value` minus the CR as it stood before this program's most recent
    // semester with closed grades. Null until two of its semesters closed.
    val delta: Double?,
    val semesterCount: Int,
    val disciplineCount: Int,
)

// Programs are ordered most recently active first. Programs without a single
// closed grade have no entry — a freshly started mestrado shows up in
// `currentTrack` before it shows up in `programs`.
data class OverallScore(
    val programs: List<ProgramScore>,
    val currentTrack: String?,
) {
    val current: ProgramScore?
        get() = programs.firstOrNull { it.track == currentTrack } ?: programs.firstOrNull()

    val isSplit: Boolean
        get() = programs.size > 1

    companion object {
        val Empty = OverallScore(programs = emptyList(), currentTrack = null)
    }
}
