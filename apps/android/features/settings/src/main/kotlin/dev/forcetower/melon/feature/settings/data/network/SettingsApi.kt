package dev.forcetower.melon.feature.settings.data.network

import dev.forcetower.melon.feature.settings.data.dto.UpdateUserSettingsRequest
import io.ktor.client.HttpClient
import io.ktor.client.request.patch
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.http.ContentType
import io.ktor.http.contentType
import javax.inject.Inject

internal class SettingsApi @Inject constructor(
    private val client: HttpClient,
) {
    suspend fun update(body: UpdateUserSettingsRequest): HttpResponse =
        client.patch("api/me/settings") {
            contentType(ContentType.Application.Json)
            setBody(body)
        }
}
