package dev.forcetower.melon.feature.auth.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.auth.domain.model.LoginError
import dev.forcetower.melon.feature.auth.domain.model.RestoreKeyChallenge
import dev.forcetower.melon.feature.auth.domain.repository.AuthRepository
import javax.inject.Inject

class BeginRestoreKeyLoginUseCase @Inject internal constructor(
    private val repository: AuthRepository,
) {
    suspend operator fun invoke(): Outcome<RestoreKeyChallenge, LoginError> = repository.beginRestoreKeyLogin()
}
