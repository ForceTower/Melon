package dev.forcetower.melon.feature.disciplines

import dev.forcetower.melon.core.database.query.DisciplineDetailEnrollmentRow
import dev.forcetower.melon.core.database.query.DisciplineDetailGradeRow
import dev.forcetower.melon.feature.disciplines.DisciplineListFixtures.grade
import dev.forcetower.melon.feature.disciplines.DisciplineListFixtures.listItem
import dev.forcetower.melon.feature.disciplines.domain.usecase.buildDisciplineDetail
import kotlin.test.Test
import kotlin.test.assertEquals

// Upstream can hand a later evaluation the id of an earlier one (an AV3 the
// teacher created from AV2's activity), so the id alone doesn't identify a grade.
internal class SharedUpstreamGradeIdTest {
    @Test
    fun theCardKeepsEveryGradeSharingAnUpstreamId() {
        val item = listItem(
            grades = listOf(
                grade(1, "Avaliação I", "AV1", "4.00", platformId = "p1"),
                grade(2, "Avaliação II", "AV2", "9.00", platformId = "p2"),
                grade(3, "Avaliação II", "AV3", "9.00", platformId = "p2"),
            ),
        )
        assertEquals(listOf("AV1", "AV2", "AV3"), item.grades.map { it.nameShort })
        assertEquals(22.0 / 3.0, item.partialAverage!!, 1e-9)
    }

    @Test
    fun aCopyOfTheSameGradeStillCollapses() {
        val item = listItem(
            grades = listOf(
                grade(1, "Avaliação I", "AV1", "4.00"),
                grade(1, "Avaliação I", "AV1", "4.00"),
            ),
        )
        assertEquals(listOf("AV1"), item.grades.map { it.nameShort })
    }

    @Test
    fun theDetailKeepsEveryGradeSharingAnUpstreamId() {
        val detail = buildDisciplineDetail(
            enrollments = listOf(enrollment),
            grades = listOf(
                detailGrade(1, "AV1", platformId = "p1"),
                detailGrade(2, "AV2", platformId = "p2"),
                detailGrade(3, "AV3", platformId = "p2"),
            ),
            lectures = emptyList(),
            materials = emptyList(),
            today = "2026-11-28",
        )
        assertEquals(listOf("AV1", "AV2", "AV3"), detail.sections.single().grades.map { it.gradeNameShort })
    }

    private val enrollment = DisciplineDetailEnrollmentRow(
        offerId = "o1",
        semesterId = "s1",
        disciplineId = "d1",
        disciplineCode = "EXA101",
        disciplineName = "Disciplina de Exemplo",
        disciplineHours = 60,
        disciplineProgram = null,
        department = null,
        offerHours = 60,
        studentClassId = "sc1",
        classId = "c1",
        classType = "Teórica",
        groupName = "T01",
        finalGrade = null,
        approved = null,
        wentToFinals = false,
        missedClasses = 0,
        teacherName = null,
    )

    private fun detailGrade(
        ordinal: Int,
        nameShort: String,
        platformId: String,
    ) = DisciplineDetailGradeRow(
        gradeId = "g$ordinal",
        gradePlatformId = platformId,
        studentClassId = "sc1",
        classId = "c1",
        evaluationId = "e1",
        evaluationName = "Teórica",
        evaluationPosition = 0,
        gradeName = "Avaliação",
        gradeNameShort = nameShort,
        ordinal = ordinal,
        weight = "10.00",
        value = "9.00",
        date = null,
    )
}
