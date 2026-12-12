package dev.forcetower.unes

import android.app.Application
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.ProcessLifecycleOwner
import com.google.firebase.crashlytics.FirebaseCrashlytics
import com.posthog.android.PostHogAndroid
import com.posthog.android.PostHogAndroidConfig
import dagger.hilt.android.HiltAndroidApp
import dev.forcetower.melon.core.analytics.Analytics
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.melon.core.network.MachineIdSource
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.unes.appicon.AppIconUnlockSync
import dev.forcetower.unes.commute.CommuteLiveUpdates
import dev.forcetower.unes.di.ApplicationScope
import dev.forcetower.unes.firebase.PushRegistrar
import dev.forcetower.unes.reminders.EvaluationReminderScheduler
import dev.forcetower.unes.reminders.PersonalEventReminderScheduler
import dev.forcetower.unes.remote.FeatureFlags
import dev.forcetower.unes.restore.RestoreKeyManager
import dev.forcetower.unes.review.ReviewPrompter
import dev.forcetower.unes.wear.WearAccountPublisher
import dev.forcetower.unes.wear.WearNudge
import dev.forcetower.unes.wear.WearUnlockReader
import javax.inject.Inject
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import timber.log.Timber

@HiltAndroidApp
internal class MelonApp : Application() {
    @Inject
    lateinit var featureFlags: FeatureFlags

    @Inject
    lateinit var foregroundSignal: ForegroundSignal

    @Inject
    lateinit var sessionStore: SessionStore

    @Inject
    lateinit var analytics: Analytics

    @Inject
    lateinit var machineIdSource: MachineIdSource

    @Inject
    lateinit var evaluationReminders: EvaluationReminderScheduler

    @Inject
    lateinit var personalEventReminders: PersonalEventReminderScheduler

    @Inject
    lateinit var pushRegistrar: PushRegistrar

    @Inject
    lateinit var commuteLiveUpdates: CommuteLiveUpdates

    @Inject
    lateinit var reviewPrompter: ReviewPrompter

    @Inject
    lateinit var restoreKeys: RestoreKeyManager

    @Inject
    lateinit var wearAccountPublisher: WearAccountPublisher

    @Inject
    lateinit var wearNudge: WearNudge

    @Inject
    lateinit var wearUnlockReader: WearUnlockReader

    @Inject
    lateinit var appIconUnlockSync: AppIconUnlockSync

    @Inject
    @ApplicationScope
    lateinit var applicationScope: CoroutineScope

    override fun onCreate() {
        super.onCreate()
        if (BuildConfig.DEBUG) {
            Timber.plant(Timber.DebugTree())
        }
        // Firebase itself auto-initializes via FirebaseInitProvider, so we
        // don't need to call FirebaseApp.initializeApp() here.
        if (!BuildConfig.SCENARIO) {
            FirebaseCrashlytics.getInstance().isCrashlyticsCollectionEnabled = !BuildConfig.DEBUG
            PostHogAndroid.setup(
                this,
                PostHogAndroidConfig(
                    projectToken = BuildConfig.POSTHOG_API_KEY,
                    host = BuildConfig.POSTHOG_HOST,
                ).apply {
                    debug = BuildConfig.DEBUG
                    optOut = BuildConfig.DEBUG
                    captureScreenViews = false
                    sessionReplay = false
                    surveys = false
                },
            )
        }
        // Analytics identity: stamp the device machine_id on every event (so
        // PostHog lines up with the OTel logs, which key on the same id), then
        // follow the session from one place — identify on login, reset on
        // logout. The initial `Unauthenticated` seed must NOT reset (that would
        // rotate the anonymous id every launch), so only reset after a real
        // login → logout transition; reset() also drops super-properties, so
        // re-stamp machine_id afterwards.
        applicationScope.launch {
            val machineId = machineIdSource.getMachineId()
            analytics.register(mapOf("machine_id" to machineId))
            var identified = false
            sessionStore.authState
                .map { (it as? AuthState.Authenticated)?.user?.id }
                .distinctUntilChanged()
                .collect { userId ->
                    when {
                        userId != null -> {
                            analytics.identify(userId)
                            identified = true
                        }
                        identified -> {
                            analytics.reset()
                            analytics.register(mapOf("machine_id" to machineId))
                            identified = false
                        }
                    }
                }
        }
        // Same seed rule as analytics; collectLatest lets a sign-out cancel an enrollment in flight.
        applicationScope.launch {
            var signedIn = false
            sessionStore.authState
                .map { (it as? AuthState.Authenticated)?.user?.id }
                .distinctUntilChanged()
                .collectLatest { userId ->
                    when {
                        userId != null -> {
                            signedIn = true
                            restoreKeys.ensureEnrolled()
                        }
                        signedIn -> {
                            signedIn = false
                            restoreKeys.forgetLocally()
                        }
                    }
                }
        }
        if (!BuildConfig.SCENARIO) {
            wearAccountPublisher.start()
            wearNudge.start()
            wearUnlockReader.start()
            appIconUnlockSync.start()
        }
        featureFlags.start()
        if (!BuildConfig.SCENARIO) reviewPrompter.start()
        if (!BuildConfig.SCENARIO) {
            applicationScope.launch {
                // A crash last run is the loudest possible "not now".
                if (FirebaseCrashlytics.getInstance().didCrashOnPreviousExecution()) {
                    reviewPrompter.noteTrouble("crash")
                }
            }
        }
        // App-lifetime like the analytics collector: also runs when a boot
        // broadcast spins the process up, so alarms re-anchor to fresh data.
        if (!BuildConfig.SCENARIO) {
            evaluationReminders.start()
            personalEventReminders.start()
        }
        // Process-wide (not per-Activity) so time-derived flows recompute
        // "today" the instant the app resumes.
        // Every app open also re-sends the push registration, so the backend
        // always holds this device's current identifier.
        ProcessLifecycleOwner.get().lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onStart(owner: LifecycleOwner) {
                foregroundSignal.pulse()
                applicationScope.launch {
                    pushRegistrar.reconcile()
                    // After the token reconcile, so a retried registration has one.
                    commuteLiveUpdates.resume()
                }
            }
        })
    }
}
