package dev.forcetower.melon.feature.assistants.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.assistants.data.network.ConnectedAppsService
import dev.forcetower.melon.feature.assistants.domain.model.ConnectedApp
import dev.forcetower.melon.feature.assistants.domain.model.ConnectedAppsError
import javax.inject.Inject

class ListConnectedAppsUseCase @Inject internal constructor(
    private val service: ConnectedAppsService,
) {
    suspend operator fun invoke(): Outcome<List<ConnectedApp>, ConnectedAppsError> = service.list()
}

class DisconnectConnectedAppUseCase @Inject internal constructor(
    private val service: ConnectedAppsService,
) {
    suspend operator fun invoke(id: String): Outcome<Unit, ConnectedAppsError> = service.disconnect(id)
}
