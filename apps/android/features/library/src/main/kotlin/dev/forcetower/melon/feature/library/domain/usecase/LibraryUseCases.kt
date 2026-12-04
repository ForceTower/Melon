package dev.forcetower.melon.feature.library.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.library.data.network.LibraryService
import dev.forcetower.melon.feature.library.domain.model.LibraryAvailabilitySnapshot
import dev.forcetower.melon.feature.library.domain.model.LibraryError
import dev.forcetower.melon.feature.library.domain.model.LibraryOverview
import dev.forcetower.melon.feature.library.domain.model.LibrarySearchPage
import dev.forcetower.melon.feature.library.domain.model.LibrarySearchRequest
import javax.inject.Inject

// Biblioteca is online-only, so every use case is a live request — no flows,
// no mirror. Grouped in one file because each is a one-line delegation.

class GetLibraryOverviewUseCase @Inject internal constructor(
    private val service: LibraryService,
) {
    suspend operator fun invoke(): Outcome<LibraryOverview, LibraryError> = service.overview()
}

class SearchLibraryUseCase @Inject internal constructor(
    private val service: LibraryService,
) {
    suspend operator fun invoke(request: LibrarySearchRequest): Outcome<LibrarySearchPage, LibraryError> =
        service.search(request)
}

class CheckLibraryAvailabilityUseCase @Inject internal constructor(
    private val service: LibraryService,
) {
    suspend operator fun invoke(workId: String): LibraryAvailabilitySnapshot = service.availability(workId)
}

class ClearLibraryRecentsUseCase @Inject internal constructor(
    private val service: LibraryService,
) {
    suspend operator fun invoke(): Outcome<Unit, LibraryError> = service.clearRecents()
}
