package dev.forcetower.melon.feature.settings.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.settings.domain.repository.AppIconUnlockRepository
import dev.forcetower.melon.feature.settings.domain.repository.SettingsError
import javax.inject.Inject

class SyncAppIconUnlocksUseCase @Inject internal constructor(
    private val repository: AppIconUnlockRepository,
) {
    suspend operator fun invoke(): Outcome<Unit, SettingsError> = repository.pushUnsynced()
}
