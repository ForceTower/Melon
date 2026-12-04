package dev.forcetower.melon.feature.auth.domain.repository

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyRegistrationOptions

internal interface RestoreKeyRepository {
    suspend fun registrationOptions(): Outcome<PasskeyRegistrationOptions, PasskeyError>

    suspend fun register(responseJson: String): Outcome<Unit, PasskeyError>

    suspend fun deactivate(): Outcome<Unit, PasskeyError>
}
