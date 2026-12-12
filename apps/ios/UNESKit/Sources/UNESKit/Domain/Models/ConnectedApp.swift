import Foundation

struct ConnectedApp: Equatable, Sendable, Identifiable {
    static let readScope = "student:read"

    let id: String
    /// Whatever the assistant called itself when it registered.
    let name: String
    let connectedAt: Date
    let lastRefreshedAt: Date?
    let scopes: [String]

    /// Unknown scope names count too: only the baseline read is left out.
    var extraPermissionCount: Int {
        Set(scopes).subtracting([Self.readScope]).count
    }
}

extension ConnectedApp {
    static func previews(now: Date) -> [ConnectedApp] {
        [
            ConnectedApp(
                id: "0b8f6c1e-2a4d-4e7b-9c1a-5d3e7f9a1b2c",
                name: "Claude",
                connectedAt: now.addingTimeInterval(-17 * 3600),
                lastRefreshedAt: now.addingTimeInterval(-2 * 3600),
                scopes: [readScope, "materials:write", "profile:write", "personal:write"]
            ),
            ConnectedApp(
                id: "3f1d9a7c-6b2e-4c58-8a0d-1e4f7b9c2d6a",
                name: "ChatGPT",
                connectedAt: now.addingTimeInterval(-16 * 3600),
                lastRefreshedAt: now.addingTimeInterval(-40 * 60),
                scopes: [readScope]
            ),
            ConnectedApp(
                id: "9c4e2b7a-1d3f-4a6b-b5c8-7e0f2a4c6d8e",
                name: "Google",
                connectedAt: now.addingTimeInterval(-9 * 86400),
                lastRefreshedAt: nil,
                scopes: [readScope]
            ),
        ]
    }
}
