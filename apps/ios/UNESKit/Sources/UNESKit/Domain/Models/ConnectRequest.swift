import Foundation

/// An assistant's sign-in waiting for this phone's approval, claimed from the
/// sign-in page's QR code.
struct ConnectRequest: Equatable, Sendable, Identifiable {
    let id: String
    /// Whatever the assistant registered with, so the site leads instead.
    let clientName: String
    let redirectHost: String
    let scopes: [String]
    let browser: String?
    let os: String?
    let city: String?
    let expiresAt: Date

    /// Only what the app can explain is offered; an unknown scope is never granted.
    var offeredScopes: [ConnectScope] {
        ConnectScope.allCases.filter { scopes.contains($0.rawValue) }
    }

    /// "Chrome · macOS · Feira de Santana", or nil when the server knew none of it.
    var origin: String? {
        let parts = [browser, os, city].compactMap { $0?.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }
}

/// The optional permissions, in the order the approval screen lists them.
enum ConnectScope: String, CaseIterable, Sendable {
    case materials = "materials:write"
    case profile = "profile:write"
    case personal = "personal:write"
}

enum ConnectRequestError: Error, Equatable {
    /// 404: unknown, expired, used, or claimed by another account.
    case expired
    case claimedByAnother
    case rateLimited
    case connection
}

extension ConnectRequest {
    static func preview(now: Date) -> ConnectRequest {
        ConnectRequest(
            id: "6d2f8a41-3c7e-4b9a-a1d5-0e8c7f2b4a96",
            clientName: "Claude",
            redirectHost: "claude.ai",
            scopes: [ConnectedApp.readScope] + ConnectScope.allCases.map(\.rawValue),
            browser: "Chrome",
            os: "macOS",
            city: "Feira de Santana",
            expiresAt: now.addingTimeInterval(5 * 60)
        )
    }
}
