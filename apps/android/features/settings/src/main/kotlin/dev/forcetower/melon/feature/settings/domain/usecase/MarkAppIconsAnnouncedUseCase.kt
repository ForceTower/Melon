package dev.forcetower.melon.feature.settings.domain.usecase

import dev.forcetower.melon.feature.settings.domain.repository.AppIconUnlockRepository
import javax.inject.Inject

class MarkAppIconsAnnouncedUseCase @Inject internal constructor(
    private val repository: AppIconUnlockRepository,
) {
    suspend operator fun invoke(icons: Set<String>) = repository.markAnnounced(icons)
}
