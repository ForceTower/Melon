package dev.forcetower.melon.core.logging.di

import co.touchlab.kermit.Logger
import co.touchlab.kermit.LoggerConfig
import co.touchlab.kermit.StaticConfig
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.core.logging.CrashReporter
import dev.forcetower.melon.core.logging.CrashReporterLogWriter
import dev.forcetower.melon.core.logging.LoggingConfig
import dev.forcetower.melon.core.logging.NoopCrashReporter
import dev.forcetower.melon.core.logging.RemoteLogWriters
import dev.forcetower.melon.core.logging.TimberLogWriter
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
internal object LoggingModule {
    @Provides
    @Singleton
    fun loggerConfig(
        config: LoggingConfig,
        remote: RemoteLogWriters,
        crashReporter: CrashReporter,
    ): LoggerConfig {
        val writers = buildList {
            // Timber trees are planted by the app at startup.
            add(TimberLogWriter())
            addAll(remote.writers)
            if (config.enableCrashReporting && crashReporter !is NoopCrashReporter) {
                add(
                    CrashReporterLogWriter(
                        reporter = crashReporter,
                        minSeverity = config.minCrashBreadcrumbSeverity,
                        minCrashSeverity = config.minCrashReportSeverity,
                    ),
                )
            }
        }
        // The Logger short-circuits anything below its minSeverity before
        // asking writers — so it must be the floor of every writer's own
        // minimum, otherwise writers that want more-verbose logs never see
        // them. Each writer then does its own final filtering via
        // isLoggable/minSeverity.
        val floor = listOf(
            config.minLocalSeverity,
            config.minRemoteSeverity,
            config.minCrashBreadcrumbSeverity,
        ).min()
        return StaticConfig(minSeverity = floor, logWriterList = writers)
    }

    @Provides
    @Singleton
    fun logger(loggerConfig: LoggerConfig): Logger = Logger(loggerConfig)
}
