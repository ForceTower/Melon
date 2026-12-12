package dev.forcetower.melon.feature.auth.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.auth.domain.model.CompanionSessionError
import dev.forcetower.melon.feature.auth.domain.model.CompanionSessionGrant
import dev.forcetower.melon.feature.auth.domain.repository.AuthRepository
import javax.inject.Inject

// `machineId` is the companion's install id, which labels the new session.
class MintCompanionSessionUseCase @Inject internal constructor(
    private val repository: AuthRepository,
) {
    suspend operator fun invoke(machineId: String?): Outcome<CompanionSessionGrant, CompanionSessionError> =
        repository.mintCompanionSession(machineId)
}
