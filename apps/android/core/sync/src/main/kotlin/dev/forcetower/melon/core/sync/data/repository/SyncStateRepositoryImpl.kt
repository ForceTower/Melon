package dev.forcetower.melon.core.sync.data.repository

import dev.forcetower.melon.core.database.dao.SyncStateDao
import dev.forcetower.melon.core.database.entity.SyncStateEntity
import dev.forcetower.melon.core.sync.domain.repository.SyncStateRepository
import javax.inject.Inject
import javax.inject.Singleton

internal const val KEY_ONBOARDING_COMPLETE = "sync.onboarding_complete"
internal const val KEY_BACKFILL_MIRROR_COMPLETE = "sync.backfill_mirror_complete"

@Singleton
internal class SyncStateRepositoryImpl @Inject constructor(
    private val dao: SyncStateDao,
) : SyncStateRepository {

    override suspend fun getOnboardingComplete(): Boolean = dao.get(KEY_ONBOARDING_COMPLETE) == "true"

    override suspend fun setOnboardingComplete(value: Boolean) {
        dao.put(SyncStateEntity(key = KEY_ONBOARDING_COMPLETE, value = value.toString()))
    }

    override suspend fun getBackfillMirrorComplete(): Boolean = dao.get(KEY_BACKFILL_MIRROR_COMPLETE) == "true"

    override suspend fun setBackfillMirrorComplete(value: Boolean) {
        dao.put(SyncStateEntity(key = KEY_BACKFILL_MIRROR_COMPLETE, value = value.toString()))
    }

    override suspend fun reset() {
        dao.clear()
    }
}
