package dev.forcetower.melon.feature.auth.data.network

import dev.forcetower.melon.feature.auth.data.dto.RestoreKeyRegisterVerifyRequest
import io.ktor.client.HttpClient
import io.ktor.client.request.delete
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.http.ContentType
import io.ktor.http.contentType
import javax.inject.Inject

// Authenticated restore-key calls; the sign-in side (`authenticate/*`) lives in `AuthService`.
internal class RestoreKeyService @Inject constructor(
    private val client: HttpClient,
) {
    suspend fun registerOptions(): HttpResponse = client.post("api/restore-key/register/options")

    suspend fun registerVerify(body: RestoreKeyRegisterVerifyRequest): HttpResponse =
        client.post("api/restore-key/register/verify") {
            contentType(ContentType.Application.Json)
            setBody(body)
        }

    suspend fun deactivate(): HttpResponse = client.delete("api/restore-key")
}
