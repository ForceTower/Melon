package dev.forcetower.melon.core.sync.domain.model

data class OnboardingStatus(
    val courseLinked: Boolean,
    // Phase 1 (current semester + first 20 messages); Phase 2 historicals
    // don't block the client.
    val initial: InitialStatus,
    val semesters: PhaseStatus,
    val messages: PhaseStatus,
    // Equivalent to `initial.state in {Done, Failed}` but kept as a top-level
    // flag so the gate's single-field read doesn't need to know about enums.
    val activeSemesterReady: Boolean,
) {
    // Phase 1 is singular (one job per student), so no total/done/failed.
    data class InitialStatus(
        val state: PhaseStatus.State,
        val appliedSemesters: Int,
    )

    data class PhaseStatus(
        val state: State,
        val total: Int = 0,
        val done: Int = 0,
        val failed: Int = 0,
    ) {
        enum class State { Pending, Running, Done, Partial, Failed, Unknown }
    }
}
