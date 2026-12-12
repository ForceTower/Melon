import ComposableArchitecture
import Foundation

@DependencyClient
struct ConnectedAppsRepository: Sendable {
    var list: @Sendable () async throws -> [ConnectedApp]
    /// Throws `APIError.server(status: 404, _)` when the connection is already gone.
    var disconnect: @Sendable (_ id: ConnectedApp.ID) async throws -> Void
}

extension ConnectedAppsRepository: TestDependencyKey {
    static let testValue = ConnectedAppsRepository()
    static let previewValue = ConnectedAppsRepository.mock()

    /// Remembers what was disconnected, so a reload doesn't bring a row back.
    static func mock() -> ConnectedAppsRepository {
        let disconnected = LockIsolated<Set<ConnectedApp.ID>>([])
        return ConnectedAppsRepository(
            list: {
                @Dependency(\.date) var date
                return ConnectedApp.previews(now: date.now).filter { !disconnected.value.contains($0.id) }
            },
            disconnect: { id in
                disconnected.withValue { _ = $0.insert(id) }
            }
        )
    }
}

extension DependencyValues {
    var connectedAppsRepository: ConnectedAppsRepository {
        get { self[ConnectedAppsRepository.self] }
        set { self[ConnectedAppsRepository.self] = newValue }
    }
}
