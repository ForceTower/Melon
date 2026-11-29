package dev.forcetower.unes.firebase

import com.google.firebase.crashlytics.FirebaseCrashlytics
import dev.forcetower.melon.core.logging.CrashReporter

// Host-side `CrashReporter` for Android, mirroring `FirebaseCrashReporter` in
// `apps/ios/UNES/App/Logging`. The core modules don't depend on
// FirebaseCrashlytics — they just hand breadcrumbs / non-fatals to whatever
// reporter the app wires in.
internal class FirebaseCrashReporter(
    private val crashlytics: FirebaseCrashlytics = FirebaseCrashlytics.getInstance(),
) : CrashReporter {
    override fun log(message: String) {
        crashlytics.log(message)
    }

    override fun recordNonFatal(
        message: String,
        throwable: Throwable?,
    ) {
        if (throwable != null) {
            crashlytics.log(message)
            crashlytics.recordException(throwable)
        } else {
            crashlytics.recordException(RuntimeException(message))
        }
    }
}
