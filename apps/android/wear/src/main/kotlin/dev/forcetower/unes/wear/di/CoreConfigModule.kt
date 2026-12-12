package dev.forcetower.unes.wear.di

import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.logging.CrashReporter
import dev.forcetower.melon.core.logging.LoggingConfig
import dev.forcetower.melon.core.network.BaseUrl
import dev.forcetower.unes.wear.BuildConfig
import dev.forcetower.unes.wear.firebase.FirebaseCrashReporter
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
internal object CoreConfigModule {
    @Provides
    fun provideBaseUrl(): BaseUrl = BaseUrl(BuildConfig.API_BASE_URL)

    // The watch ships its own logs to `api/logs`, under its own machine id and service name.
    @Provides
    fun provideLoggingConfig(): LoggingConfig =
        LoggingConfig(
            serviceName = "melon-wearos",
            serviceVersion = BuildConfig.VERSION_NAME,
            apiBaseUrl = BuildConfig.API_BASE_URL,
        )

    @Provides
    @Singleton
    fun provideCrashReporter(): CrashReporter = FirebaseCrashReporter()

    @Provides
    @Singleton
    fun provideClock(): AppClock = AppClock()
}
