import ComposableArchitecture
import Foundation
import Testing

@testable import UNESKit

struct CompanionSessionTests {
    private static let phone = Session(
        accessToken: "phone-access",
        refreshToken: "phone-refresh",
        user: SessionUser(id: "u1", name: "Estudante Exemplo", imageUrl: nil)
    )

    private static let issued = Data(#"""
    {"ok":true,"message":"Companion session issued","data":{"accessToken":"watch-access","refreshToken":"watch-refresh",\#
    "user":{"id":"u1","name":"Estudante Exemplo","alternateName":null,"imageUrl":null}}}
    """#.utf8)

    @Test
    func mintsTheWatchItsOwnPairWithoutTouchingThePhones() async throws {
        let store = SessionStore.inMemory(initial: Self.phone)
        let sent = LockIsolated<APIRequest?>(nil)

        let watch = try await withDependencies {
            $0.sessionStore = store
            $0.apiClient.send = { request in
                sent.setValue(request)
                return Self.issued
            }
        } operation: {
            try await AuthRepository.liveValue.companionSession(machineId: "watch-machine")
        }

        #expect(watch == Session(accessToken: "watch-access", refreshToken: "watch-refresh", user: Self.phone.user))
        #expect(store.current() == Self.phone)
        let request = try #require(sent.value)
        #expect(request.method == "POST")
        #expect(request.path == "api/auth/companion-session")
        #expect(request.authorization == .session)
        let body = try JSONSerialization.jsonObject(with: #require(request.body)) as? [String: String]
        #expect(body == ["refreshToken": "phone-refresh", "machineId": "watch-machine"])
    }

    @Test
    func aSessionWithoutARefreshTokenCannotVouchForTheWatch() async throws {
        let legacy = Session(accessToken: "legacy-access", refreshToken: "", user: Self.phone.user)

        let watch = try await withDependencies {
            $0.sessionStore = .inMemory(initial: legacy)
            $0.apiClient.send = { _ in
                Issue.record("Minting needs the refresh token, so nothing should be sent")
                throw APIError.invalidResponse
            }
        } operation: {
            try await AuthRepository.liveValue.companionSession(machineId: "watch-machine")
        }

        #expect(watch == nil)
    }
}
