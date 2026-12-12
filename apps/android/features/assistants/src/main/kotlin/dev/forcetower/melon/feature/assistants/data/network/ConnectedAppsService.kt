package dev.forcetower.melon.feature.assistants.data.network

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.ApiEnvelope
import dev.forcetower.melon.feature.assistants.data.dto.ConnectedAppsBody
import dev.forcetower.melon.feature.assistants.domain.model.ConnectedApp
import dev.forcetower.melon.feature.assistants.domain.model.ConnectedAppsError
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.http.HttpStatusCode
import io.ktor.http.encodeURLPathPart
import io.ktor.http.isSuccess
import javax.inject.Inject
import kotlin.coroutines.cancellation.CancellationException

internal class ConnectedAppsService @Inject constructor(
    private val client: HttpClient,
) {

    suspend fun list(): Outcome<List<ConnectedApp>, ConnectedAppsError> =
        try {
            val response = client.get("api/connected-apps")
            val body = response.takeIf { it.status.isSuccess() }
                ?.body<ApiEnvelope<ConnectedAppsBody>>()
                ?.takeIf { it.ok }
                ?.data
            if (body == null) Outcome.Err(ConnectedAppsError.Connection) else Outcome.Ok(body.toDomain())
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (_: Exception) {
            Outcome.Err(ConnectedAppsError.Connection)
        }

    suspend fun disconnect(id: String): Outcome<Unit, ConnectedAppsError> =
        try {
            val status = client.delete("api/connected-apps/${id.encodeURLPathPart()}").status
            when {
                status.isSuccess() -> Outcome.Ok(Unit)
                status == HttpStatusCode.NotFound -> Outcome.Err(ConnectedAppsError.NotFound)
                else -> Outcome.Err(ConnectedAppsError.Connection)
            }
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (_: Exception) {
            Outcome.Err(ConnectedAppsError.Connection)
        }
}
