package dev.forcetower.melon.core.network

import io.ktor.client.HttpClientConfig
import io.ktor.client.plugins.HttpResponseValidator

internal fun HttpClientConfig<*>.installTlsDiagnostics(monitor: TlsInterceptionMonitor) {
    HttpResponseValidator {
        validateResponse { response -> monitor.clear(response.call.request.url.host) }
        handleResponseExceptionWithRequest { cause, request ->
            if (cause is NetworkError) return@handleResponseExceptionWithRequest
            val diagnostic = TlsDiagnosticReporter.consume(request.url.host)
            if (diagnostic != null) {
                val error = diagnostic.toNetworkError(cause)
                if (error is NetworkError.Tls.Intercepted) {
                    monitor.report(request.url.host, error.displayName)
                }
                throw error
            }
        }
    }
}
