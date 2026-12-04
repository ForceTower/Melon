package dev.forcetower.melon.feature.courseprogress.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.courseprogress.data.CourseProgressRepository
import dev.forcetower.melon.feature.courseprogress.domain.model.CourseProgressError
import javax.inject.Inject

class ResetCurriculumVersionUseCase @Inject internal constructor(
    private val repository: CourseProgressRepository,
) {
    suspend operator fun invoke(): Outcome<Unit, CourseProgressError> = repository.resetVersion()
}
