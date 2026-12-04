package dev.forcetower.melon.core.network

sealed class NetworkError(
    message: String?,
    cause: Throwable?,
) : Exception(message, cause) {
    sealed class Tls(
        message: String?,
        cause: Throwable?,
    ) : NetworkError(message, cause) {
        // The typical cause is a corporate proxy or local AV that re-signs traffic with
        // its own root CA. productName is the curated, user-friendly name (e.g. "Fortinet")
        // when the issuer matched a known product; otherwise null.
        class Intercepted(
            val productName: String?,
            val issuerCommonName: String?,
            val issuerOrganization: String?,
            cause: Throwable?,
        ) : Tls(
            message = "TLS chain signed by untrusted issuer" +
                (productName ?: issuerOrganization ?: issuerCommonName)
                    ?.let { " ($it)" }
                    .orEmpty(),
            cause = cause,
        ) {
            val displayName: String? get() = productName ?: issuerOrganization ?: issuerCommonName
        }

        // notBefore/notAfter are null when the engine couldn't extract the dates.
        class ClockSkew(
            val deviceTimeEpochSeconds: Long,
            val notBeforeEpochSeconds: Long?,
            val notAfterEpochSeconds: Long?,
            cause: Throwable?,
        ) : Tls("TLS handshake failed: device clock outside certificate validity window", cause)

        class Generic(
            cause: Throwable?,
        ) : Tls("TLS handshake failed", cause)
    }

    class Other(
        cause: Throwable?,
    ) : NetworkError(cause?.message, cause)
}
