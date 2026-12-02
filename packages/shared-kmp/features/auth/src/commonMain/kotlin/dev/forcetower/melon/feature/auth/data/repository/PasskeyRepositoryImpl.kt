package dev.forcetower.melon.feature.auth.data.repository

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.ApiEnvelope
import dev.forcetower.melon.feature.auth.data.dto.PasskeyCredentialsResponse
import dev.forcetower.melon.feature.auth.data.dto.PasskeyRenameRequest
import dev.forcetower.melon.feature.auth.data.mapper.toDomain
import dev.forcetower.melon.feature.auth.data.mapper.toVerifyRequest
import dev.forcetower.melon.feature.auth.data.network.PasskeyService
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAttestation
import dev.forcetower.melon.feature.auth.domain.model.PasskeyCredential
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyRegistrationOptions
import dev.forcetower.melon.feature.auth.domain.repository.PasskeyRepository
import dev.zacsweers.metro.AppScope
import dev.zacsweers.metro.ContributesBinding
import dev.zacsweers.metro.Inject
import dev.zacsweers.metro.SingleIn
import io.ktor.client.call.body
import kotlinx.serialization.json.JsonObject

@Inject
@SingleIn(AppScope::class)
@ContributesBinding(AppScope::class)
internal class PasskeyRepositoryImpl(
    private val api: PasskeyService,
    logger: Logger,
) : PasskeyRepository {

    private val log = logger.withTag("PasskeyRepositoryImpl")

    override suspend fun registrationOptions(): Outcome<PasskeyRegistrationOptions, PasskeyError> =
        passkeyCall(log, "registrationOptions") {
            val response = api.registerOptions()
            when (val status = response.status.value) {
                in 200..299 -> {
                    // Pass the server's creation-options object through verbatim;
                    // CredentialManager consumes exactly this JSON shape.
                    val envelope = response.body<ApiEnvelope<JsonObject>>()
                    val data = envelope.data ?: run {
                        log.w { "registrationOptions 2xx with null data" }
                        return@passkeyCall Outcome.Err(PasskeyError.Unexpected)
                    }
                    Outcome.Ok(PasskeyRegistrationOptions(requestJson = data.toString()))
                }
                else -> passkeyStatusError(log, "registrationOptions", status, response)
            }
        }

    override suspend fun register(
        attestation: PasskeyAttestation,
        deviceName: String?,
    ): Outcome<Unit, PasskeyError> =
        passkeyCall(log, "register") {
            val response = api.registerVerify(attestation.toVerifyRequest(deviceName))
            when (val status = response.status.value) {
                in 200..299 -> Outcome.Ok(Unit)
                else -> passkeyStatusError(log, "register", status, response)
            }
        }

    override suspend fun list(): Outcome<List<PasskeyCredential>, PasskeyError> =
        passkeyCall(log, "list") {
            val response = api.credentials()
            when (val status = response.status.value) {
                in 200..299 -> {
                    val envelope = response.body<ApiEnvelope<PasskeyCredentialsResponse>>()
                    Outcome.Ok(envelope.data?.credentials.orEmpty().map { it.toDomain() })
                }
                else -> passkeyStatusError(log, "list", status, response)
            }
        }

    override suspend fun rename(
        id: String,
        deviceName: String,
    ): Outcome<Unit, PasskeyError> =
        passkeyCall(log, "rename") {
            val response = api.rename(id, PasskeyRenameRequest(deviceName))
            when (val status = response.status.value) {
                in 200..299 -> Outcome.Ok(Unit)
                404 -> Outcome.Err(PasskeyError.NotFound)
                else -> passkeyStatusError(log, "rename", status, response)
            }
        }

    override suspend fun delete(id: String): Outcome<Unit, PasskeyError> =
        passkeyCall(log, "delete") {
            val response = api.delete(id)
            when (val status = response.status.value) {
                in 200..299 -> Outcome.Ok(Unit)
                404 -> Outcome.Err(PasskeyError.NotFound)
                else -> passkeyStatusError(log, "delete", status, response)
            }
        }
}
