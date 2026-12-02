package dev.forcetower.melon.feature.auth.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyRegistrationOptions
import dev.forcetower.melon.feature.auth.domain.repository.RestoreKeyRepository
import dev.zacsweers.metro.Inject

@Inject
class GetRestoreKeyRegistrationOptionsUseCase internal constructor(
    private val repository: RestoreKeyRepository,
) {
    suspend operator fun invoke(): Outcome<PasskeyRegistrationOptions, PasskeyError> = repository.registrationOptions()
}
