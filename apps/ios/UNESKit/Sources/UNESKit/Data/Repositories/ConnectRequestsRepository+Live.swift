import ComposableArchitecture
import Foundation

private let log = Log.scoped("ConnectRequestsRepository")

extension ConnectRequestsRepository: DependencyKey {
    static let liveValue = ConnectRequestsRepository(
        claim: { code in
            @Dependency(\.apiClient) var apiClient
            log.debug("claim start")
            do {
                // The code rides the body, never the path, so it stays out of access logs.
                let dto = try await apiClient.post(
                    ConnectRequestDTO.self,
                    to: "api/connect-requests/claim",
                    body: ConnectClaimBody(code: code)
                )
                let request = try dto.domain()
                log.info("claim ok scopes=\(request.scopes.count)")
                return request
            } catch {
                throw mapped("claim", error)
            }
        },
        approve: { id, scopes in
            @Dependency(\.apiClient) var apiClient
            log.debug("approve start")
            do {
                try await apiClient.post(
                    to: "api/connect-requests/\(id)/approve",
                    body: ConnectApproveBody(scopes: scopes)
                )
                log.info("approve ok scopes=\(scopes.count)")
            } catch {
                throw mapped("approve", error)
            }
        },
        deny: { id in
            @Dependency(\.apiClient) var apiClient
            log.debug("deny start")
            do {
                try await apiClient.post(to: "api/connect-requests/\(id)/deny")
                log.info("deny ok")
            } catch {
                throw mapped("deny", error)
            }
        }
    )

    private static func mapped(_ operation: String, _ error: any Error) -> any Error {
        switch error {
        case is CancellationError:
            return error
        case APIError.server(404, _):
            log.info("\(operation) not found: expired, used or another account's")
            return ConnectRequestError.expired
        case APIError.server(409, _):
            log.warn("\(operation) claimed by another account")
            return ConnectRequestError.claimedByAnother
        case APIError.server(429, _):
            log.warn("\(operation) rate limited")
            return ConnectRequestError.rateLimited
        case let APIError.server(status, message):
            log.warn("\(operation) server \(status) message=\(message ?? "<none>")")
            return ConnectRequestError.connection
        case is URLError:
            log.warn("\(operation) transport failure", error: error)
            return ConnectRequestError.connection
        default:
            log.error("\(operation) failed", error: error)
            return ConnectRequestError.connection
        }
    }
}
