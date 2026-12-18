import Foundation

// MARK: - POST api/connect-requests/claim

struct ConnectClaimBody: Codable, Equatable, Sendable {
    let code: String
}

struct ConnectRequestDTO: Decodable {
    let id: String
    let client: Client
    let scopes: [String]?
    let device: Device?
    let city: String?
    /// ISO string with fractional seconds, which `JSONDecoder`'s `.iso8601` cannot parse.
    let expiresAt: String

    struct Client: Decodable {
        let name: String
        let redirectHost: String
    }

    struct Device: Decodable {
        let browser: String?
        let os: String?
    }
}

// MARK: - POST api/connect-requests/{id}/approve

struct ConnectApproveBody: Codable, Equatable, Sendable {
    let scopes: [String]
}

enum ConnectRequestDTOError: Error, Equatable {
    case invalidInstant(String)
}

extension ConnectRequestDTO {
    func domain() throws -> ConnectRequest {
        let fractional = Date.ISO8601FormatStyle(includingFractionalSeconds: true)
        guard let expiresAt = (try? Date(expiresAt, strategy: fractional)) ?? (try? Date(expiresAt, strategy: .iso8601))
        else { throw ConnectRequestDTOError.invalidInstant(expiresAt) }
        return ConnectRequest(
            id: id,
            clientName: client.name,
            redirectHost: client.redirectHost,
            scopes: scopes ?? [],
            browser: device?.browser,
            os: device?.os,
            city: city,
            expiresAt: expiresAt
        )
    }
}
