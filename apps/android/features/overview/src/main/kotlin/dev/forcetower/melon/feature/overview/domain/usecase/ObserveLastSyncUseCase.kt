package dev.forcetower.melon.feature.overview.domain.usecase

import dev.forcetower.melon.core.database.dao.StudentDao
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow

// Raw ISO-8601 string; null until the first sync.
class ObserveLastSyncUseCase @Inject internal constructor(
    private val studentDao: StudentDao,
) {
    operator fun invoke(): Flow<String?> = studentDao.observeLastSyncCompletedAt()
}
