package dev.forcetower.melon.feature.retrospective.domain.usecase

import dev.forcetower.melon.core.database.dao.AcademicDao
import dev.forcetower.melon.core.database.dao.SemesterDao
import dev.forcetower.melon.feature.retrospective.domain.internal.buildRetrospectiveDeck
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectiveDeck
import javax.inject.Inject
import kotlinx.coroutines.flow.first

// Null when the semester isn't mirrored on this device.
class LoadRetrospectiveDeckUseCase @Inject internal constructor(
    private val semesterDao: SemesterDao,
    private val academicDao: AcademicDao,
) {
    suspend operator fun invoke(semesterCode: String): RetrospectiveDeck? =
        buildRetrospectiveDeck(
            semesterCode = semesterCode,
            semesters = semesterDao.observeAll().first(),
            enrollments = academicDao.observeAllEnrolledDisciplines().first(),
        )
}
