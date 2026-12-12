package dev.forcetower.unes.wear.sync

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.workDataOf
import dagger.hilt.android.qualifiers.ApplicationContext
import java.util.concurrent.TimeUnit
import javax.inject.Inject

internal class MirrorRefreshScheduler @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val connected = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    // The safety net: a push that reaches the phone in the background wakes neither app.
    fun schedulePeriodic() {
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
            PERIODIC_WORK,
            ExistingPeriodicWorkPolicy.KEEP,
            PeriodicWorkRequestBuilder<MirrorRefreshWorker>(PERIOD_HOURS, TimeUnit.HOURS)
                .setConstraints(connected)
                .build(),
        )
    }

    fun refreshNow() {
        WorkManager.getInstance(context).enqueueUniqueWork(
            NUDGE_WORK,
            // A newer nudge restarts the fetch, so it never returns data older than the nudge.
            ExistingWorkPolicy.REPLACE,
            OneTimeWorkRequestBuilder<MirrorRefreshWorker>()
                .setConstraints(connected)
                .setInputData(workDataOf(MirrorRefreshWorker.KEY_NOW to true))
                .build(),
        )
    }

    private companion object {
        const val PERIODIC_WORK = "mirror-refresh-periodic"
        const val NUDGE_WORK = "mirror-refresh-nudge"
        const val PERIOD_HOURS = 1L
    }
}
