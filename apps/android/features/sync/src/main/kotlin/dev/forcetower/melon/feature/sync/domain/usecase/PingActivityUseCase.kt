package dev.forcetower.melon.feature.sync.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.sync.domain.model.SyncError
import dev.forcetower.melon.core.sync.domain.repository.MirrorRepository
import javax.inject.Inject

class PingActivityUseCase @Inject internal constructor(
    private val mirror: MirrorRepository,
) {
    suspend operator fun invoke(): Outcome<Unit, SyncError> = mirror.pingActivity()
}
