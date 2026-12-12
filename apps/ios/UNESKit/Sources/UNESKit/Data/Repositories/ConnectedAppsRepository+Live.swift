import ComposableArchitecture
import Foundation

private let log = Log.scoped("ConnectedAppsRepository")

extension ConnectedAppsRepository: DependencyKey {
    static let liveValue = ConnectedAppsRepository(
        list: {
            @Dependency(\.apiClient) var apiClient
            log.debug("list start")
            do {
                let dto = try await apiClient.get(ConnectedAppsDTO.self, from: "api/connected-apps")
                let apps = try dto.domain()
                log.info("list ok count=\(apps.count)")
                return apps
            } catch {
                logFailure("list", error)
                throw error
            }
        },
        disconnect: { id in
            @Dependency(\.apiClient) var apiClient
            log.debug("disconnect start")
            do {
                try await apiClient.delete("api/connected-apps/\(id)")
                log.info("disconnect ok")
            } catch {
                logFailure("disconnect", error)
                throw error
            }
        }
    )

    private static func logFailure(_ operation: String, _ error: any Error) {
        switch error {
        case APIError.server(401, _):
            log.warn("\(operation) unauthorized")
        case let APIError.server(status, message):
            log.warn("\(operation) server \(status) message=\(message ?? "<none>")")
        case APIError.emptyEnvelope:
            log.warn("\(operation) 2xx envelope had null data")
        case is URLError:
            log.warn("\(operation) transport failure", error: error)
        default:
            log.error("\(operation) failed", error: error)
        }
    }
}
