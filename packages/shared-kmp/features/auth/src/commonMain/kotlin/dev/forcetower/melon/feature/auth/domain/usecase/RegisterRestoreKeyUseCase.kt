package dev.forcetower.melon.feature.auth.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAttestation
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import dev.forcetower.melon.feature.auth.domain.repository.RestoreKeyRepository
import dev.zacsweers.metro.Inject

@Inject
class RegisterRestoreKeyUseCase internal constructor(
    private val repository: RestoreKeyRepository,
) {
    suspend operator fun invoke(attestation: PasskeyAttestation): Outcome<Unit, PasskeyError> =
        repository.register(attestation)
}
