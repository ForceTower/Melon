package dev.forcetower.melon.feature.retrospective.data.network

import dev.forcetower.melon.core.network.ApiEnvelope
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectivePercentile
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import io.ktor.http.isSuccess
import javax.inject.Inject
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.serialization.Serializable

internal class RetrospectiveService @Inject constructor(
    private val client: HttpClient,
) {
    suspend fun percentiles(semesterCode: String): List<RetrospectivePercentile> =
        try {
            client.get("api/retrospective") { parameter("semester", semesterCode) }
                .takeIf { it.status.isSuccess() }
                ?.body<ApiEnvelope<RetrospectiveDTO>>()
                ?.takeIf { it.ok }
                ?.data
                ?.toDomain()
                .orEmpty()
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (_: Exception) {
            emptyList()
        }
}

@Serializable
internal data class RetrospectiveDTO(
    val disciplines: List<Discipline>,
) {
    @Serializable
    data class Discipline(
        val disciplineId: String,
        val name: String,
        val percentile: Int? = null,
        val cohortSize: Int,
    )

    fun toDomain(): List<RetrospectivePercentile> =
        disciplines.map {
            RetrospectivePercentile(
                disciplineId = it.disciplineId,
                name = it.name,
                percentile = it.percentile,
                cohortSize = it.cohortSize,
            )
        }
}
