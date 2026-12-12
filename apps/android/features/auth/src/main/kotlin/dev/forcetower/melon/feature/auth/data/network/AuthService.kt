package dev.forcetower.melon.feature.auth.data.network

import dev.forcetower.melon.feature.auth.data.dto.CompanionSessionRequest
import dev.forcetower.melon.feature.auth.data.dto.LoginRequest
import dev.forcetower.melon.feature.auth.data.dto.PasskeyAuthOptionsRequest
import dev.forcetower.melon.feature.auth.data.dto.PasskeyAuthVerifyRequest
import dev.forcetower.melon.feature.auth.data.dto.RestoreKeyAuthVerifyRequest
import io.ktor.client.HttpClient
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.http.ContentType
import io.ktor.http.contentType
import javax.inject.Inject
import kotlinx.serialization.json.JsonObject

internal class AuthService @Inject constructor(
    private val client: HttpClient,
) {
    suspend fun login(body: LoginRequest): HttpResponse =
        client.post("api/auth/login") {
            contentType(ContentType.Application.Json)
            setBody(body)
        }

    suspend fun passkeyAuthOptions(body: PasskeyAuthOptionsRequest): HttpResponse =
        client.post("api/passkey/authenticate/options") {
            contentType(ContentType.Application.Json)
            setBody(body)
        }

    suspend fun passkeyAuthVerify(body: PasskeyAuthVerifyRequest): HttpResponse =
        client.post("api/passkey/authenticate/verify") {
            contentType(ContentType.Application.Json)
            setBody(body)
        }

    suspend fun restoreKeyAuthOptions(): HttpResponse =
        client.post("api/restore-key/authenticate/options") {
            contentType(ContentType.Application.Json)
            setBody(JsonObject(emptyMap()))
        }

    suspend fun restoreKeyAuthVerify(body: RestoreKeyAuthVerifyRequest): HttpResponse =
        client.post("api/restore-key/authenticate/verify") {
            contentType(ContentType.Application.Json)
            setBody(body)
        }

    suspend fun companionSession(body: CompanionSessionRequest): HttpResponse =
        client.post("api/auth/companion-session") {
            contentType(ContentType.Application.Json)
            setBody(body)
        }
}
