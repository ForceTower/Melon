package dev.forcetower.melon.feature.settings.domain.usecase

import dev.forcetower.melon.feature.settings.domain.model.UserSettings
import dev.forcetower.melon.feature.settings.domain.repository.SettingsRepository
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow

class ObserveSettingsUseCase @Inject internal constructor(
    private val repository: SettingsRepository,
) {
    operator fun invoke(): Flow<UserSettings?> = repository.observe()
}
