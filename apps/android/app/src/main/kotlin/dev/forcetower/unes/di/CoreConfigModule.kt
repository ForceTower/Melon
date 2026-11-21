package dev.forcetower.unes.di

import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.core.analytics.Analytics
import dev.forcetower.melon.core.analytics.NoOpAnalytics
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.logging.CrashReporter
import dev.forcetower.melon.core.logging.LoggingConfig
import dev.forcetower.melon.core.logging.NoopCrashReporter
import dev.forcetower.melon.core.network.BaseUrl
import dev.forcetower.unes.BuildConfig
import dev.forcetower.unes.analytics.PostHogAnalytics
import dev.forcetower.unes.firebase.FirebaseCrashReporter
import javax.inject.Singleton
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.datetime.TimeZone

// The values the core modules need from the app: build config and the
// Firebase/PostHog implementations they deliberately don't depend on.
@Module
@InstallIn(SingletonComponent::class)
internal object CoreConfigModule {

    // Prod origin by default; debug builds can point at a local API with
    // `-Pmelon.apiBaseUrl=…` (see app/build.gradle.kts).
    @Provides
    fun provideBaseUrl(): BaseUrl = BaseUrl(BuildConfig.API_BASE_URL)

    @Provides
    fun provideLoggingConfig(): LoggingConfig =
        LoggingConfig(
            apiBaseUrl = BuildConfig.API_BASE_URL,
            enableRemote = !BuildConfig.SCENARIO,
            enableCrashReporting = !BuildConfig.SCENARIO,
        )

    // Routes logger non-fatals and breadcrumbs into Crashlytics.
    @Provides
    @Singleton
    fun provideCrashReporter(): CrashReporter = if (BuildConfig.SCENARIO) NoopCrashReporter else FirebaseCrashReporter()

    // The PostHog SDK is initialized in MelonApp; this wrapper forwards typed events.
    @Provides
    @Singleton
    fun provideAnalytics(): Analytics = if (BuildConfig.SCENARIO) NoOpAnalytics else PostHogAnalytics()

    @Provides
    @Singleton
    fun provideClock(): AppClock =
        if (BuildConfig.SCENARIO) {
            AppClock(
                object : Clock {
                    override fun now(): Instant = Instant.parse("2026-10-02T13:00:00Z")
                },
                TimeZone.of("America/Bahia"),
            )
        } else {
            AppClock()
        }
}
