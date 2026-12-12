package dev.forcetower.unes.wear

import android.app.Application
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.ProcessLifecycleOwner
import com.google.firebase.crashlytics.FirebaseCrashlytics
import dagger.hilt.android.HiltAndroidApp
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.unes.wear.surfaces.WatchSurfaces
import dev.forcetower.unes.wear.sync.MirrorRefreshScheduler
import dev.forcetower.unes.wear.sync.WatchSync
import javax.inject.Inject
import timber.log.Timber

@HiltAndroidApp
internal class MelonWearApp : Application() {
    @Inject
    lateinit var foregroundSignal: ForegroundSignal

    @Inject
    lateinit var watchSync: WatchSync

    @Inject
    lateinit var surfaces: WatchSurfaces

    @Inject
    lateinit var refreshScheduler: MirrorRefreshScheduler

    override fun onCreate() {
        super.onCreate()
        if (BuildConfig.DEBUG) {
            Timber.plant(Timber.DebugTree())
        }
        FirebaseCrashlytics.getInstance().isCrashlyticsCollectionEnabled = !BuildConfig.DEBUG
        surfaces.start()
        refreshScheduler.schedulePeriodic()
        // Process-wide, so a resume recomputes "today" and refetches a stale mirror.
        ProcessLifecycleOwner.get().lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onStart(owner: LifecycleOwner) {
                foregroundSignal.pulse()
                watchSync.onForeground()
            }
        })
    }
}
