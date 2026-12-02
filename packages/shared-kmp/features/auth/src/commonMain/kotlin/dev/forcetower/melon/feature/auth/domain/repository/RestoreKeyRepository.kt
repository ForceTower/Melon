package dev.forcetower.melon.feature.auth.domain.repository

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAttestation
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyRegistrationOptions

// Enrolls and revokes the signed-in session's restore key; signing in with one is `AuthRepository`'s.
internal interface RestoreKeyRepository {
    suspend fun registrationOptions(): Outcome<PasskeyRegistrationOptions, PasskeyError>

    suspend fun register(attestation: PasskeyAttestation): Outcome<Unit, PasskeyError>

    suspend fun deactivate(): Outcome<Unit, PasskeyError>
}
