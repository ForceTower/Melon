package dev.forcetower.melon.core.sync.domain.repository

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.sync.domain.model.MessagePageResult
import dev.forcetower.melon.core.sync.domain.model.OnboardingStatus
import dev.forcetower.melon.core.sync.domain.model.SemesterSummary
import dev.forcetower.melon.core.sync.domain.model.SyncError

interface MirrorRepository {
    suspend fun syncProfile(): Outcome<Unit, SyncError>
    suspend fun syncSemesterList(): Outcome<List<SemesterSummary>, SyncError>
    suspend fun syncSemester(semesterId: String): Outcome<Unit, SyncError>

    // Local read, no network: already-mirrored semesters whose server
    // `dirtyAt` (as recorded by the last syncSemesterList) moved past the
    // one their last syncSemester applied. Refresh re-pulls these so a
    // result posted after a semester ends still reaches the mirror.
    suspend fun listStaleMirroredSemesterIds(): List<String>

    suspend fun fetchOnboardingStatus(): Outcome<OnboardingStatus, SyncError>

    // The first page (no cursor) first replays star changes the server has
    // not acknowledged.
    suspend fun syncMessages(
        since: String?,
        cursor: String?,
    ): Outcome<MessagePageResult, SyncError>

    // Pulls the canonical 90-day academic-calendar window and replaces the
    // local mirror wholesale.
    suspend fun syncCalendarEvents(): Outcome<Int, SyncError>

    // Bumps last_active_at on the server.
    suspend fun pingActivity(): Outcome<Unit, SyncError>
}
