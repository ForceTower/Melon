package dev.forcetower.melon.feature.courseprogress.domain.usecase

import dev.forcetower.melon.feature.courseprogress.data.CourseProgressRepository
import dev.forcetower.melon.feature.courseprogress.domain.model.CourseProgress
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow

// Null means nothing has been synced yet on this device.
class ObserveCourseProgressUseCase @Inject internal constructor(
    private val repository: CourseProgressRepository,
) {
    operator fun invoke(): Flow<CourseProgress?> = repository.observe()
}
