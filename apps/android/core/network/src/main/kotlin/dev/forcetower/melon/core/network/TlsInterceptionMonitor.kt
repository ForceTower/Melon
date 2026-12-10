package dev.forcetower.melon.core.network

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update

data class TlsInterception(
    val host: String,
    val issuerName: String?,
)

// Remembers that the network re-signs the API's TLS (campus Fortinet, antivirus
// HTTPS inspection). Repositories collapse that into a generic transport error,
// so this is what lets Home explain why sync stopped. Any later response from
// the same host clears it.
class TlsInterceptionMonitor {
    val interception: StateFlow<TlsInterception?>
        field = MutableStateFlow<TlsInterception?>(null)

    internal fun report(
        host: String,
        issuerName: String?,
    ) {
        interception.value = TlsInterception(host, issuerName)
    }

    internal fun clear(host: String) {
        interception.update { current -> current?.takeUnless { it.host.equals(host, ignoreCase = true) } }
    }
}
