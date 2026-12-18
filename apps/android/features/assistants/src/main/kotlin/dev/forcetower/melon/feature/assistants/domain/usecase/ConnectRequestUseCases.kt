package dev.forcetower.melon.feature.assistants.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.assistants.data.network.ConnectRequestsService
import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequest
import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequestError
import dev.forcetower.melon.feature.assistants.domain.model.OptionalScope
import javax.inject.Inject

class ClaimConnectRequestUseCase @Inject internal constructor(
    private val service: ConnectRequestsService,
) {
    suspend operator fun invoke(code: String): Outcome<ConnectRequest, ConnectRequestError> = service.claim(code)
}

class ApproveConnectRequestUseCase @Inject internal constructor(
    private val service: ConnectRequestsService,
) {
    suspend operator fun invoke(
        id: String,
        scopes: Set<OptionalScope>,
    ): Outcome<Unit, ConnectRequestError> = service.approve(id, scopes)
}

class DenyConnectRequestUseCase @Inject internal constructor(
    private val service: ConnectRequestsService,
) {
    suspend operator fun invoke(id: String): Outcome<Unit, ConnectRequestError> = service.deny(id)
}
