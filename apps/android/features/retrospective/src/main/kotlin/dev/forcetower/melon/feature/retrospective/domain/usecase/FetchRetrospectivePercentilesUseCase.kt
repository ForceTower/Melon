package dev.forcetower.melon.feature.retrospective.domain.usecase

import dev.forcetower.melon.feature.retrospective.data.network.RetrospectiveService
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectivePercentile
import javax.inject.Inject

// The one live slice of the Retrospectiva: turma percentiles need the other
// students' rows. Empty on any failure — offline just means no turma card.
class FetchRetrospectivePercentilesUseCase @Inject internal constructor(
    private val service: RetrospectiveService,
) {
    suspend operator fun invoke(semesterCode: String): List<RetrospectivePercentile> = service.percentiles(semesterCode)
}
