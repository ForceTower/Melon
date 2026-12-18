package dev.forcetower.melon.feature.assistants.data.network

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.ApiEnvelope
import dev.forcetower.melon.feature.assistants.data.dto.ApproveConnectRequestBody
import dev.forcetower.melon.feature.assistants.data.dto.ClaimConnectRequestBody
import dev.forcetower.melon.feature.assistants.data.dto.ConnectRequestBody
import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequest
import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequestError
import dev.forcetower.melon.feature.assistants.domain.model.OptionalScope
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.http.ContentType
import io.ktor.http.HttpStatusCode
import io.ktor.http.contentType
import io.ktor.http.encodeURLPathPart
import io.ktor.http.isSuccess
import javax.inject.Inject
import kotlin.coroutines.cancellation.CancellationException

internal class ConnectRequestsService @Inject constructor(
    private val client: HttpClient,
) {

    // The code goes in the body, never the path, so it stays out of access logs.
    suspend fun claim(code: String): Outcome<ConnectRequest, ConnectRequestError> =
        request(
            send = {
                client.post("api/connect-requests/claim") {
                    contentType(ContentType.Application.Json)
                    setBody(ClaimConnectRequestBody(code))
                }
            },
            read = { response ->
                response.body<ApiEnvelope<ConnectRequestBody>>().takeIf { it.ok }?.data?.toDomain()
            },
        )

    suspend fun approve(
        id: String,
        scopes: Set<OptionalScope>,
    ): Outcome<Unit, ConnectRequestError> =
        request(
            send = {
                client.post("api/connect-requests/${id.encodeURLPathPart()}/approve") {
                    contentType(ContentType.Application.Json)
                    setBody(ApproveConnectRequestBody(listOf(READ_SCOPE) + scopes.sorted().map { it.wire }))
                }
            },
            read = {},
        )

    suspend fun deny(id: String): Outcome<Unit, ConnectRequestError> =
        request(
            send = { client.post("api/connect-requests/${id.encodeURLPathPart()}/deny") },
            read = {},
        )

    private suspend fun <T : Any> request(
        send: suspend () -> HttpResponse,
        read: suspend (HttpResponse) -> T?,
    ): Outcome<T, ConnectRequestError> =
        try {
            val response = send()
            when (response.status) {
                HttpStatusCode.NotFound -> Outcome.Err(ConnectRequestError.Expired)
                HttpStatusCode.Conflict -> Outcome.Err(ConnectRequestError.ClaimedByAnother)
                HttpStatusCode.TooManyRequests -> Outcome.Err(ConnectRequestError.RateLimited)
                else ->
                    response
                        .takeIf { it.status.isSuccess() }
                        ?.let { read(it) }
                        ?.let { Outcome.Ok(it) }
                        ?: Outcome.Err(ConnectRequestError.Connection)
            }
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (_: Exception) {
            Outcome.Err(ConnectRequestError.Connection)
        }

    private companion object {
        const val READ_SCOPE = "student:read"
    }
}
