package dev.forcetower.melon.feature.campusevent.domain.usecase

import dev.forcetower.melon.feature.campusevent.data.CampusEventRepository
import javax.inject.Inject

class RefreshCampusEventUseCase @Inject internal constructor(
    private val repository: CampusEventRepository,
) {
    suspend operator fun invoke() = repository.refresh()
}
