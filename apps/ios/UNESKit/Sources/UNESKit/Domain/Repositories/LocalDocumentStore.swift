import ComposableArchitecture
import Foundation

/// One file per kind, replaced on every successful refresh.
@DependencyClient
struct LocalDocumentStore: Sendable {
    /// The offline copy the signed-in account saved on this device, or nil
    /// before its first fetch.
    var load: @Sendable (_ document: AcademicDocument) -> StoredAcademicDocument? = { _ in nil }
    var save: @Sendable (_ document: AcademicDocument, _ fileURL: URL) throws -> StoredAcademicDocument
    /// Deletes every offline copy, whichever account saved it.
    var clear: @Sendable () throws -> Void
}

extension LocalDocumentStore: TestDependencyKey {
    static let testValue = LocalDocumentStore()

    static let previewValue = LocalDocumentStore(
        load: { _ in nil },
        save: { _, fileURL in
            StoredAcademicDocument(fileURL: fileURL, version: 1, savedAt: .now)
        },
        clear: {}
    )
}

extension DependencyValues {
    var localDocuments: LocalDocumentStore {
        get { self[LocalDocumentStore.self] }
        set { self[LocalDocumentStore.self] = newValue }
    }
}
