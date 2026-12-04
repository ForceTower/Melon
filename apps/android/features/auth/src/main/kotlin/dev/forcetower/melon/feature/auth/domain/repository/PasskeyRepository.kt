package dev.forcetower.melon.feature.auth.domain.repository

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAttestation
import dev.forcetower.melon.feature.auth.domain.model.PasskeyCredential
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyRegistrationOptions

internal interface PasskeyRepository {
    suspend fun registrationOptions(): Outcome<PasskeyRegistrationOptions, PasskeyError>

    suspend fun register(
        attestation: PasskeyAttestation,
        deviceName: String?,
    ): Outcome<Unit, PasskeyError>

    suspend fun list(): Outcome<List<PasskeyCredential>, PasskeyError>

    suspend fun rename(
        id: String,
        deviceName: String,
    ): Outcome<Unit, PasskeyError>

    suspend fun delete(id: String): Outcome<Unit, PasskeyError>
}
