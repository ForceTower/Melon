package dev.forcetower.melon.feature.me.domain.model

enum class AcademicDocument(
    val kind: String,
    val fileName: String,
) {
    EnrollmentCertificate("enrollment-certificate", "comprovante-matricula.pdf"),
    AcademicHistory("academic-history", "historico-escolar.pdf"),
}

// `fresh` is false when the backend fell back to the newest stored version
// after the portal fetch failed.
class FetchedAcademicDocument(
    val bytes: ByteArray,
    val fileName: String,
    val fresh: Boolean,
    val generatedAtIso: String,
)

enum class DocumentFetchError {
    // The backend answered 404: the portal did not issue this document for
    // the student.
    Unavailable,

    Connection,
}
