package dev.forcetower.unes.ui.feature.retrospective

import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectiveDeck

// Previews only.
internal object RetrospectiveFixtures {
    val deck = RetrospectiveDeck(
        semesterCode = "20261",
        semesterLabel = "2026.1",
        nextLabel = "2026.2",
        glance = RetrospectiveDeck.Glance(disciplines = 5, classHours = 270),
        grades = RetrospectiveDeck.Grades(media = 7.4, bestGrade = 9.2, bestDiscipline = "Estruturas Discretas"),
        attendance = RetrospectiveDeck.Attendance(percent = 94, missedHours = 16),
        victory = RetrospectiveDeck.Victory(discipline = "Cálculo II", grade = 6.4, viaFinal = true),
        score = RetrospectiveDeck.ScoreCard(value = 6.7, previous = 6.6, series = listOf(6.2, 6.4, 6.6, 6.7)),
        failures = emptyList(),
        turma = RetrospectiveDeck.Turma(discipline = "Estruturas Discretas", percentile = 88, cohortSize = 41),
    )
}
