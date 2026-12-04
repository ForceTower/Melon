package dev.forcetower.melon.feature.enrollment.data.network

import dev.forcetower.melon.feature.enrollment.data.dto.SubmitEnrollmentRequest
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.http.ContentType
import io.ktor.http.contentType
import javax.inject.Inject

internal class EnrollmentApi @Inject constructor(
    private val client: HttpClient,
) {
    suspend fun window(): HttpResponse = client.get("api/enrollment/window")

    suspend fun offers(): HttpResponse = client.get("api/enrollment/offers")

    suspend fun submit(body: SubmitEnrollmentRequest): HttpResponse =
        client.post("api/enrollment/submit") {
            contentType(ContentType.Application.Json)
            setBody(body)
        }
}
