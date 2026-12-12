package dev.forcetower.melon.feature.settings.domain.usecase

import dev.forcetower.melon.feature.settings.domain.model.AppIconUnlocks
import dev.forcetower.melon.feature.settings.domain.repository.AppIconUnlockRepository
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow

class ObserveAppIconUnlocksUseCase @Inject internal constructor(
    private val repository: AppIconUnlockRepository,
) {
    operator fun invoke(): Flow<AppIconUnlocks> = repository.observe()
}
