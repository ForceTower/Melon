package dev.forcetower.melon.feature.overview.domain.internal

import dev.forcetower.melon.core.database.entity.SemesterEntity

// Same rule SyncViewModel and GetReadyOverviewUseCase use so "current
// semester" stays consistent.
internal fun pickActiveSemester(
    all: List<SemesterEntity>,
    todayIso: String,
): SemesterEntity? {
    if (all.isEmpty()) return null
    val active = all.firstOrNull { it.startDate <= todayIso && todayIso <= it.endDate }
    if (active != null) return active
    return all.maxByOrNull { it.startDate }
}
