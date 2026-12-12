package dev.forcetower.unes.wear.firebase

import com.google.firebase.crashlytics.FirebaseCrashlytics
import dev.forcetower.melon.core.logging.CrashReporter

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
