package dev.forcetower.melon.core.network.di

import co.touchlab.kermit.Logger
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.core.logging.LoggingConfig
import dev.forcetower.melon.core.logging.RemoteLogWriters
import dev.forcetower.melon.core.network.ApiLogWriter
import dev.forcetower.melon.core.network.AuthTokenSource
import dev.forcetower.melon.core.network.BaseUrl
import dev.forcetower.melon.core.network.MachineIdSource
import dev.forcetower.melon.core.network.TlsDiagnosticInterceptor
import dev.forcetower.melon.core.network.TlsInterceptionMonitor
import dev.forcetower.melon.core.network.TokenRefresher
import dev.forcetower.melon.core.network.apiJson
import dev.forcetower.melon.core.network.buildHttpClient
import io.ktor.client.HttpClient
import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.engine.okhttp.OkHttp
import javax.inject.Singleton
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.serialization.json.Json

@Module
@InstallIn(SingletonComponent::class)
internal object NetworkModule {
    @Provides
    @Singleton
    fun json(): Json = apiJson()

    @Provides
    @Singleton
    fun tlsInterceptionMonitor(): TlsInterceptionMonitor = TlsInterceptionMonitor()

    @Provides
    @Singleton
    fun engine(): HttpClientEngine =
        OkHttp.create {
            // Production trust path is the platform default — we never install a
            // custom X509TrustManager. The interceptor only runs AFTER OkHttp's
            // own TLS path has already accepted or rejected the connection.
            config {
                addInterceptor(TlsDiagnosticInterceptor())
            }
        }

    @Provides
    @Singleton
    fun httpClient(
        engine: HttpClientEngine,
        baseUrl: BaseUrl,
        authTokenSource: AuthTokenSource,
        tokenRefresher: TokenRefresher,
        machineIdSource: MachineIdSource,
        tlsInterceptionMonitor: TlsInterceptionMonitor,
        json: Json,
        logger: Logger,
    ): HttpClient =
        buildHttpClient(
            engine,
            baseUrl,
            authTokenSource,
            tokenRefresher,
            machineIdSource,
            tlsInterceptionMonitor,
            json,
            logger,
        )

    // Contributes the ApiLogWriter into Kermit's writer list — lives here
    // rather than in LoggingModule because constructing the writer needs
    // MachineIdSource + MachineIdInterceptor, which are network concerns
    // that core/logging can't see without a dep cycle.
    @Provides
    @Singleton
    fun remoteLogWriters(
        loggingConfig: LoggingConfig,
        engine: HttpClientEngine,
        machineIdSource: MachineIdSource,
        json: Json,
    ): RemoteLogWriters {
        if (!loggingConfig.enableRemote || loggingConfig.apiBaseUrl == null) {
            return RemoteLogWriters.Empty
        }
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
        val http = ApiLogWriter.buildHttpClient(engine, json, machineIdSource)
        return RemoteLogWriters(listOf(ApiLogWriter.create(scope, http, loggingConfig)))
    }
}
