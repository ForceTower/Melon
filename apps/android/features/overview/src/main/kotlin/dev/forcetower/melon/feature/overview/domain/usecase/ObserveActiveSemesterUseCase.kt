package dev.forcetower.melon.feature.overview.domain.usecase

import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.melon.core.common.tickerFlow
import dev.forcetower.melon.core.database.dao.SemesterDao
import dev.forcetower.melon.feature.overview.domain.internal.pickActiveSemester
import dev.forcetower.melon.feature.overview.domain.model.OverviewActiveSemester
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged

// The ticker re-picks the semester when the local day rolls over.
class ObserveActiveSemesterUseCase @Inject internal constructor(
    private val clock: AppClock,
    private val semesterDao: SemesterDao,
    private val foreground: ForegroundSignal,
) {
    operator fun invoke(): Flow<OverviewActiveSemester?> =
        combine(
            semesterDao.observeAll(),
            tickerFlow(60_000, foreground.pulses, clock),
        ) { semesters, now ->
            pickActiveSemester(semesters, now.date.toString())?.let {
                OverviewActiveSemester(code = it.code, startDate = it.startDate, endDate = it.endDate)
            }
        }.distinctUntilChanged()
}
