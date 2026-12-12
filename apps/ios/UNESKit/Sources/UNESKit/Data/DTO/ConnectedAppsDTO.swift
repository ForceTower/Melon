import Foundation

// MARK: - GET api/connected-apps

struct ConnectedAppsDTO: Decodable {
    let apps: [AppDTO]

    struct AppDTO: Decodable {
        let id: String
        let name: String
        /// Instants are ISO strings with fractional seconds, which
        /// `JSONDecoder`'s `.iso8601` cannot parse.
        let connectedAt: String
        let lastRefreshedAt: String?
        /// Absent on servers that predate scopes.
        let scopes: [String]?
    }
}

enum ConnectedAppsDTOError: Error, Equatable {
    case invalidInstant(String)
}

private let fractionalISO8601 = Date.ISO8601FormatStyle(includingFractionalSeconds: true)

private func instant(_ raw: String) -> Date? {
    (try? Date(raw, strategy: fractionalISO8601)) ?? (try? Date(raw, strategy: .iso8601))
}

extension ConnectedAppsDTO {
    func domain() throws -> [ConnectedApp] {
        try apps.map { app in
            guard let connectedAt = instant(app.connectedAt) else {
                throw ConnectedAppsDTOError.invalidInstant(app.connectedAt)
            }
            return ConnectedApp(
                id: app.id,
                name: app.name,
                connectedAt: connectedAt,
                lastRefreshedAt: app.lastRefreshedAt.flatMap(instant),
                scopes: app.scopes ?? []
            )
        }
    }
}
