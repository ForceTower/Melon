package dev.forcetower.unes.wear.sync

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import dagger.hilt.EntryPoint
import dagger.hilt.InstallIn
import dagger.hilt.android.EntryPointAccessors
import dagger.hilt.components.SingletonComponent
import kotlinx.coroutines.CancellationException

// A fetch in a worker outlives the listener service that asked for it and waits for a connection.
internal class MirrorRefreshWorker(
    context: Context,
    params: WorkerParameters,
) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val watchSync = EntryPointAccessors
            .fromApplication(applicationContext, MirrorRefreshEntryPoint::class.java)
            .watchSync()
        val fetched = try {
            if (inputData.getBoolean(KEY_NOW, false)) watchSync.syncNow() else watchSync.syncIfStale()
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            false
        }
        return if (fetched || runAttemptCount >= MAX_RETRIES) Result.success() else Result.retry()
    }

    companion object {
        const val KEY_NOW = "now"
        private const val MAX_RETRIES = 3
    }
}

// WorkManager creates the worker itself, so it can't take constructor injection.
@EntryPoint
@InstallIn(SingletonComponent::class)
internal interface MirrorRefreshEntryPoint {
    fun watchSync(): WatchSync
}
