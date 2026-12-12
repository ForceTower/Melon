package dev.forcetower.unes.wear.sync

import dev.forcetower.melon.core.storage.KeyValueStorage
import javax.inject.Inject
import kotlin.time.Duration
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Instant

internal class WatchFreshness @Inject constructor(
    private val storage: KeyValueStorage,
) {
    suspend fun lastRefresh(): Instant? = storage.get(KEY)?.toLongOrNull()?.let(Instant::fromEpochMilliseconds)

    suspend fun markRefreshed(now: Instant) {
        storage.put(KEY, now.toEpochMilliseconds().toString())
    }

    suspend fun clear() {
        storage.remove(KEY)
    }

    companion object {
        val staleAfter: Duration = 15.minutes

        fun isStale(
            lastRefresh: Instant?,
            now: Instant,
        ): Boolean = lastRefresh == null || now - lastRefresh >= staleAfter

        private const val KEY = "watch.last_refresh_at"
    }
}
