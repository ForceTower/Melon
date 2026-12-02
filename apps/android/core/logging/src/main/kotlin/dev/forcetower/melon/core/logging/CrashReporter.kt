package dev.forcetower.melon.core.logging

// App-provided bridge to Crashlytics, so the core modules stay free of Firebase.
interface CrashReporter {
    fun log(message: String)
    fun recordNonFatal(
        message: String,
        throwable: Throwable?,
    )
}

object NoopCrashReporter : CrashReporter {
    override fun log(message: String) = Unit
    override fun recordNonFatal(
        message: String,
        throwable: Throwable?,
    ) = Unit
}
