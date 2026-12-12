package dev.forcetower.melon.feature.settings.domain.usecase

import dev.forcetower.melon.feature.settings.domain.repository.AppIconUnlockRepository
import javax.inject.Inject

class UnlockAppIconsUseCase @Inject internal constructor(
    private val repository: AppIconUnlockRepository,
) {
    // Returns the names that were not unlocked before.
    suspend operator fun invoke(icons: Set<String>): Set<String> = repository.unlock(icons)
}
