package dev.forcetower.unes.wear.sync

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.sync.domain.model.SyncError
import dev.forcetower.melon.core.sync.domain.repository.MirrorRepository
import dev.forcetower.melon.feature.sync.domain.usecase.SyncMessagesUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.SyncSemesterListUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.SyncSemesterUseCase
import javax.inject.Inject

// The watch shows only the running semester and the inbox, so the profile and calendar are skipped.
internal class RefreshWatchMirrorUseCase @Inject constructor(
    private val syncSemesterList: SyncSemesterListUseCase,
    private val syncSemester: SyncSemesterUseCase,
    private val syncMessages: SyncMessagesUseCase,
    private val mirror: MirrorRepository,
    private val clock: AppClock,
    logger: Logger,
) {
    private val log = logger.withTag("RefreshWatchMirror")

    suspend operator fun invoke(): Outcome<Unit, SyncError> {
        val summaries = when (val result = syncSemesterList()) {
            is Outcome.Err -> {
                log.w { "refresh aborted at semester list err=${result.error}" }
                return result
            }
            is Outcome.Ok -> result.value
        }

        // Lex compare of yyyy-MM-dd matches calendar order.
        val today = clock.localNow().date.toString()
        val running = summaries.filter { today in it.startDate..it.endDate }
        val active = running.ifEmpty { listOfNotNull(summaries.maxByOrNull { it.startDate }) }
        val targets = (active.map { it.id } + mirror.listStaleMirroredSemesterIds()).distinct()
        for (semesterId in targets) {
            when (val result = syncSemester(semesterId)) {
                is Outcome.Err -> {
                    log.w { "refresh failed on semester id=$semesterId err=${result.error}" }
                    return result
                }
                is Outcome.Ok -> Unit
            }
        }

        // An inbox hiccup keeps the schedule that just landed.
        when (val result = syncMessages()) {
            is Outcome.Err -> log.w { "messages refresh failed (ignored) err=${result.error}" }
            is Outcome.Ok -> Unit
        }

        log.i { "refresh complete semesters=${targets.size}" }
        return Outcome.Ok(Unit)
    }
}
