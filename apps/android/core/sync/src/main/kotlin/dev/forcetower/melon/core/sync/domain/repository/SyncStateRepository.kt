package dev.forcetower.melon.core.sync.domain.repository

interface SyncStateRepository {
    suspend fun getOnboardingComplete(): Boolean
    suspend fun setOnboardingComplete(value: Boolean)
    suspend fun getBackfillMirrorComplete(): Boolean
    suspend fun setBackfillMirrorComplete(value: Boolean)
    suspend fun reset()
}
