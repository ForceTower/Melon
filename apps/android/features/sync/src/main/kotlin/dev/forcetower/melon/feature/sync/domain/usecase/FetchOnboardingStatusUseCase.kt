package dev.forcetower.melon.feature.sync.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.sync.domain.model.OnboardingStatus
import dev.forcetower.melon.core.sync.domain.model.SyncError
import dev.forcetower.melon.core.sync.domain.repository.MirrorRepository
import javax.inject.Inject

class FetchOnboardingStatusUseCase @Inject internal constructor(
    private val mirror: MirrorRepository,
) {
    suspend operator fun invoke(): Outcome<OnboardingStatus, SyncError> = mirror.fetchOnboardingStatus()
}
