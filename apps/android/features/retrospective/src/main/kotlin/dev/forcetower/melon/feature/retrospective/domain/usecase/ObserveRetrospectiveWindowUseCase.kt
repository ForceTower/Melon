package dev.forcetower.melon.feature.retrospective.domain.usecase

import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.database.dao.AcademicDao
import dev.forcetower.melon.core.database.dao.SemesterDao
import dev.forcetower.melon.feature.retrospective.domain.internal.latestEndedSemester
import dev.forcetower.melon.feature.retrospective.domain.internal.retrospectiveWindowCode
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged

// The code of the semester whose Retrospectiva is open today; null outside the
// window or while its grades are still landing. `ignoreWindow` hands back the
// newest ended semester regardless, so debug builds can reach the story.
class ObserveRetrospectiveWindowUseCase @Inject internal constructor(
    private val clock: AppClock,
    private val semesterDao: SemesterDao,
    private val academicDao: AcademicDao,
) {
    operator fun invoke(ignoreWindow: Boolean = false): Flow<String?> =
        combine(
            semesterDao.observeAll(),
            academicDao.observeAllEnrolledDisciplines(),
        ) { semesters, enrollments ->
            val today = clock.localNow().date
            if (ignoreWindow) {
                latestEndedSemester(semesters, today)?.first?.code
            } else {
                retrospectiveWindowCode(semesters, enrollments, today)
            }
        }.distinctUntilChanged()
}
