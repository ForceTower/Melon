package dev.forcetower.melon.feature.auth.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyRegistrationOptions
import dev.forcetower.melon.feature.auth.domain.repository.PasskeyRepository
import javax.inject.Inject

class GetPasskeyRegistrationOptionsUseCase @Inject internal constructor(
    private val repository: PasskeyRepository,
) {
    suspend operator fun invoke(): Outcome<PasskeyRegistrationOptions, PasskeyError> = repository.registrationOptions()
}
