package dev.forcetower.melon.feature.retrospective

import dev.forcetower.melon.core.database.entity.SemesterEntity
import dev.forcetower.melon.core.database.query.EnrolledDisciplineRow
import dev.forcetower.melon.feature.retrospective.domain.internal.buildRetrospectiveDeck
import dev.forcetower.melon.feature.retrospective.domain.internal.nextSemesterLabel
import dev.forcetower.melon.feature.retrospective.domain.internal.retrospectiveWindowCode
import dev.forcetower.melon.feature.retrospective.domain.internal.semesterLabel
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectiveDeck
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectivePercentile
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.datetime.LocalDate

class RetrospectiveDeckBuilderTest {

    private val previous = semester("s0", code = "20252", start = "2025-08-01", end = "2025-12-10")
    private val recapped = semester("s1", code = "20261", start = "2026-02-18", end = "2026-07-08")

    @Test
    fun the_window_stays_shut_during_the_grade_posting_buffer() {
        val enrollments = listOf(row("o1", recapped, grade = "7.7"))

        assertNull(retrospectiveWindowCode(listOf(recapped), enrollments, LocalDate(2026, 7, 14)))
        assertEquals("20261", retrospectiveWindowCode(listOf(recapped), enrollments, LocalDate(2026, 7, 15)))
    }

    @Test
    fun the_window_closes_fourteen_days_after_the_end() {
        val enrollments = listOf(row("o1", recapped, grade = "7.7"))

        assertEquals("20261", retrospectiveWindowCode(listOf(recapped), enrollments, LocalDate(2026, 7, 22)))
        assertNull(retrospectiveWindowCode(listOf(recapped), enrollments, LocalDate(2026, 7, 23)))
    }

    @Test
    fun the_window_stays_shut_while_the_semester_runs() {
        val running = semester("s2", code = "20262", start = "2026-08-01", end = "2026-12-10")
        val enrollments = listOf(row("o1", running, grade = "7.7"))

        assertNull(retrospectiveWindowCode(listOf(running), enrollments, LocalDate(2026, 7, 19)))
    }

    @Test
    fun the_window_stays_shut_while_most_results_are_pending() {
        val enrollments = listOf(
            row("o1", recapped, grade = "7.7"),
            row("o2", recapped, grade = null),
            row("o3", recapped, grade = null),
        )

        assertNull(retrospectiveWindowCode(listOf(recapped), enrollments, LocalDate(2026, 7, 19)))
    }

    @Test
    fun the_deck_distills_the_semester_from_the_mirror() {
        val deck = deck(
            row("o1", recapped, grade = "9.2", hours = 60, missed = 4, name = "Estruturas Discretas"),
            row("o2", recapped, grade = "6.0", hours = 30, missed = 2, name = "Cálculo I"),
        )

        assertEquals("2026.1", deck.semesterLabel)
        assertEquals("2026.2", deck.nextLabel)
        assertEquals(RetrospectiveDeck.Glance(disciplines = 2, classHours = 90), deck.glance)
        assertEquals(8.13, deck.grades?.media ?: 0.0, absoluteTolerance = 0.01)
        assertEquals("Estruturas Discretas", deck.grades?.bestDiscipline)
        assertEquals(RetrospectiveDeck.Attendance(percent = 93, missedHours = 6), deck.attendance)
    }

    @Test
    fun a_survived_final_is_the_victory_over_a_lower_direct_pass() {
        val deck = deck(
            row("o1", recapped, grade = "5.5", name = "Física I"),
            row("o2", recapped, grade = "6.4", name = "Álgebra Linear", wentToFinals = true),
            row("o3", recapped, grade = "9.0", name = "Programação"),
        )

        assertEquals(RetrospectiveDeck.Victory("Álgebra Linear", 6.4, viaFinal = true), deck.victory)
    }

    @Test
    fun without_finals_the_victory_is_the_lowest_passing_grade() {
        val deck = deck(
            row("o1", recapped, grade = "5.5", name = "Física I"),
            row("o2", recapped, grade = "3.0", name = "Química", approved = false),
            row("o3", recapped, grade = "9.0", name = "Programação"),
        )

        assertEquals(RetrospectiveDeck.Victory("Física I", 5.5, viaFinal = false), deck.victory)
        assertEquals(listOf("Química"), deck.failures)
        assertEquals(RetrospectiveDeck.Profile.Freshman, deck.profile)
    }

    @Test
    fun the_score_reads_the_cr_before_and_after_the_semester() {
        val deck = deck(
            row("o0", previous, grade = "6.0"),
            row("o1", recapped, grade = "8.0"),
        )

        val score = assertNotNull(deck.score)
        assertEquals(7.0, score.value)
        assertEquals(6.0, score.previous)
        assertEquals(listOf(6.0, 7.0), score.series)
        assertEquals(RetrospectiveDeck.Profile.Veteran, deck.profile)
    }

    @Test
    fun another_program_does_not_move_the_score() {
        val masters = semester("m1", code = "25.2RUE", start = "2025-08-01", end = "2025-12-10", track = "RUE")
        val deck = buildRetrospectiveDeck(
            semesterCode = "20261",
            semesters = listOf(masters, recapped),
            enrollments = listOf(row("m", masters, grade = "10.0"), row("o1", recapped, grade = "8.0")),
        )

        val score = assertNotNull(deck?.score)
        assertTrue(score.isFirst)
        assertEquals(8.0, score.value)
    }

    @Test
    fun group_rows_merge_into_one_discipline_without_summing_absences() {
        val deck = deck(
            row("o1", recapped, grade = "8.0", missed = 6, group = "T01"),
            row("o1", recapped, grade = "8.0", missed = 6, group = "T01P01"),
        )

        assertEquals(1, deck.glance.disciplines)
        assertEquals(6, deck.attendance?.missedHours)
    }

    @Test
    fun the_best_turma_percentile_wins() {
        val deck = deck(row("o1", recapped, grade = "8.0")).merging(
            listOf(
                RetrospectivePercentile("d1", "Cálculo I", percentile = 62, cohortSize = 40),
                RetrospectivePercentile("d2", "Física I", percentile = 88, cohortSize = 35),
                RetrospectivePercentile("d3", "Química", percentile = null, cohortSize = 3),
            ),
        )

        assertEquals(RetrospectiveDeck.Turma("Física I", percentile = 88, cohortSize = 35), deck.turma)
    }

    @Test
    fun semester_labels_follow_the_upstream_code() {
        assertEquals("2026.1", semesterLabel("20261"))
        assertEquals("2026.2", nextSemesterLabel("20261"))
        assertEquals("2027.1", nextSemesterLabel("20262"))
        assertEquals("25.2RUE", semesterLabel("25.2RUE"))
    }

    private fun deck(vararg rows: EnrolledDisciplineRow): RetrospectiveDeck =
        assertNotNull(buildRetrospectiveDeck("20261", listOf(previous, recapped), rows.toList()))

    private fun semester(
        id: String,
        code: String,
        start: String,
        end: String,
        track: String? = null,
    ) = SemesterEntity(
        id = id,
        platformId = 0,
        code = code,
        description = code,
        startDate = start,
        endDate = end,
        track = track,
    )

    private fun row(
        offerId: String,
        semester: SemesterEntity,
        grade: String?,
        hours: Int = 60,
        missed: Int? = null,
        name: String = "Disciplina $offerId",
        group: String = "T01",
        approved: Boolean? = grade?.let { it.toDouble() >= 5.0 },
        wentToFinals: Boolean = false,
    ) = EnrolledDisciplineRow(
        studentClassId = "sc-$offerId-$group",
        classId = "c-$offerId-$group",
        classType = "Teórica",
        groupName = group,
        offerId = offerId,
        semesterId = semester.id,
        disciplineHours = hours,
        disciplineId = "d-$offerId",
        disciplineCode = "EXA$offerId",
        disciplineName = name,
        department = null,
        finalGrade = grade,
        approved = approved,
        wentToFinals = wentToFinals,
        missedClasses = missed,
        teacherName = null,
    )
}
