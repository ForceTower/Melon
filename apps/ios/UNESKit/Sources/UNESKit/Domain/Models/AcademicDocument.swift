import Foundation

/// The raw value doubles as the request identifier the endpoint will take.
enum AcademicDocument: String, Equatable, Sendable, CaseIterable {
    case enrollmentCertificate = "enrollment-certificate"
    case academicHistory = "academic-history"

    var fileName: String {
        switch self {
        case .enrollmentCertificate: "comprovante-matricula.pdf"
        case .academicHistory: "historico-escolar.pdf"
        }
    }
}

/// A downloaded document: the local file plus whether the backend produced
/// it fresh or fell back to the newest stored version after the portal
/// fetch failed.
struct FetchedAcademicDocument: Equatable, Sendable {
    var fileURL: URL
    var isFresh: Bool
    var generatedAt: Date
}

/// `version` bumps on every successful refresh.
struct StoredAcademicDocument: Equatable, Sendable {
    var fileURL: URL
    var version: Int
    var savedAt: Date
}
