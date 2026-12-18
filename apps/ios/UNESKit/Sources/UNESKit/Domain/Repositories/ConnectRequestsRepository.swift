import ComposableArchitecture
import Foundation

/// Every call throws `ConnectRequestError`.
@DependencyClient
struct ConnectRequestsRepository: Sendable {
    var claim: @Sendable (_ code: String) async throws -> ConnectRequest
    var approve: @Sendable (_ id: ConnectRequest.ID, _ scopes: [String]) async throws -> Void
    var deny: @Sendable (_ id: ConnectRequest.ID) async throws -> Void
}

extension ConnectRequestsRepository: TestDependencyKey {
    static let testValue = ConnectRequestsRepository()

    static let previewValue = ConnectRequestsRepository(
        claim: { _ in
            @Dependency(\.date) var date
            return ConnectRequest.preview(now: date.now)
        },
        approve: { _, _ in },
        deny: { _ in }
    )
}

extension DependencyValues {
    var connectRequestsRepository: ConnectRequestsRepository {
        get { self[ConnectRequestsRepository.self] }
        set { self[ConnectRequestsRepository.self] = newValue }
    }
}
