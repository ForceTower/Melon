package dev.forcetower.melon.feature.auth.data.repository

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.ApiEnvelope
import dev.forcetower.melon.feature.auth.data.dto.RestoreKeyRegisterVerifyRequest
import dev.forcetower.melon.feature.auth.data.mapper.toDto
import dev.forcetower.melon.feature.auth.data.network.RestoreKeyService
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAttestation
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyRegistrationOptions
import dev.forcetower.melon.feature.auth.domain.repository.RestoreKeyRepository
import dev.zacsweers.metro.AppScope
import dev.zacsweers.metro.ContributesBinding
import dev.zacsweers.metro.Inject
import dev.zacsweers.metro.SingleIn
import io.ktor.client.call.body
import kotlinx.serialization.json.JsonObject

@Inject
@SingleIn(AppScope::class)
@ContributesBinding(AppScope::class)
internal class RestoreKeyRepositoryImpl(
    private val api: RestoreKeyService,
    logger: Logger,
) : RestoreKeyRepository {

    private val log = logger.withTag("RestoreKeyRepositoryImpl")

    override suspend fun registrationOptions(): Outcome<PasskeyRegistrationOptions, PasskeyError> =
        passkeyCall(log, "restoreKeyOptions") {
            val response = api.registerOptions()
            when (val status = response.status.value) {
                in 200..299 -> {
                    val data = response.body<ApiEnvelope<JsonObject>>().data ?: run {
                        log.w { "restoreKeyOptions 2xx with null data" }
                        return@passkeyCall Outcome.Err(PasskeyError.Unexpected)
                    }
                    Outcome.Ok(PasskeyRegistrationOptions(requestJson = data.toString()))
                }
                else -> passkeyStatusError(log, "restoreKeyOptions", status, response)
            }
        }

    override suspend fun register(attestation: PasskeyAttestation): Outcome<Unit, PasskeyError> =
        passkeyCall(log, "restoreKeyRegister") {
            val response = api.registerVerify(RestoreKeyRegisterVerifyRequest(response = attestation.toDto()))
            when (val status = response.status.value) {
                in 200..299 -> Outcome.Ok(Unit)
                else -> passkeyStatusError(log, "restoreKeyRegister", status, response)
            }
        }

    override suspend fun deactivate(): Outcome<Unit, PasskeyError> =
        passkeyCall(log, "restoreKeyDeactivate") {
            val response = api.deactivate()
            when (val status = response.status.value) {
                in 200..299 -> Outcome.Ok(Unit)
                else -> passkeyStatusError(log, "restoreKeyDeactivate", status, response)
            }
        }
}
