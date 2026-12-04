package dev.forcetower.melon.feature.sync.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.sync.domain.model.SemesterSummary
import dev.forcetower.melon.core.sync.domain.model.SyncError
import dev.forcetower.melon.core.sync.domain.repository.MirrorRepository
import javax.inject.Inject

class SyncSemesterListUseCase @Inject internal constructor(
    private val mirror: MirrorRepository,
) {
    suspend operator fun invoke(): Outcome<List<SemesterSummary>, SyncError> = mirror.syncSemesterList()
}
