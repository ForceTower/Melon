package dev.forcetower.melon.feature.auth.data.repository

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.ApiEnvelope
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import io.ktor.client.call.body
import io.ktor.client.statement.HttpResponse
import kotlinx.coroutines.CancellationException
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.JsonObject

// Shared transport-failure envelope for the authenticated passkey and
// restore-key calls. Cancellation propagates; a bad body is Unexpected;
// anything else on the wire is NoConnection.
internal inline fun <T> passkeyCall(
    log: Logger,
    op: String,
    block: () -> Outcome<T, PasskeyError>,
): Outcome<T, PasskeyError> =
    try {
        block()
    } catch (cancellation: CancellationException) {
        throw cancellation
    } catch (ex: SerializationException) {
        log.e(throwable = ex) { "$op failed: deserialization" }
        Outcome.Err(PasskeyError.Unexpected)
    } catch (ex: Throwable) {
        log.w(throwable = ex) { "$op failed: transport" }
        Outcome.Err(PasskeyError.NoConnection)
    }

internal suspend fun passkeyStatusError(
    log: Logger,
    op: String,
    status: Int,
    response: HttpResponse,
): Outcome<Nothing, PasskeyError> =
    when (status) {
        in 500..599 -> {
            val envelope = runCatching { response.body<ApiEnvelope<JsonObject>>() }.getOrNull()
            log.w { "$op server $status message=${envelope?.message ?: "<none>"}" }
            Outcome.Err(PasskeyError.Server(envelope?.message))
        }
        else -> {
            log.w { "$op unexpected status $status" }
            Outcome.Err(PasskeyError.Unexpected)
        }
    }
