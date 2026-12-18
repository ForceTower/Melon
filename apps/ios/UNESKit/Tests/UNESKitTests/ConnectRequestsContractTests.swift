import ComposableArchitecture
import Foundation
import Testing

@testable import UNESKit

/// `contracts/v1/connect-requests.json`: `claim` is the `data` of
/// `POST api/connect-requests/claim`; the bodies are what the app sends.
private struct ConnectRequestsContract: Decodable {
    let claimBody: ConnectClaimBody
    let claim: ConnectRequestDTO
    let approveBody: ConnectApproveBody

    static func rawData() throws -> Data {
        var root = URL(fileURLWithPath: #filePath)
        for _ in 0..<6 { root.deleteLastPathComponent() }
        return try Data(contentsOf: root.appending(path: "contracts/v1/connect-requests.json"))
    }

    static func load() throws -> ConnectRequestsContract {
        try JSONDecoder().decode(ConnectRequestsContract.self, from: rawData())
    }

    /// The contract's `claim` wrapped in the envelope the API answers with.
    static func claimEnvelope() throws -> Data {
        let root = try #require(try JSONSerialization.jsonObject(with: rawData()) as? [String: Any])
        return try JSONSerialization.data(withJSONObject: ["ok": true, "message": NSNull(), "data": root["claim"] as Any])
    }
}

private func jsonObject(_ value: some Encodable) throws -> NSDictionary {
    try #require(try JSONSerialization.jsonObject(with: JSONEncoder().encode(value)) as? NSDictionary)
}

struct ConnectRequestsContractTests {
    @Test
    func theClaimDecodesEveryField() throws {
        let request = try ConnectRequestsContract.load().claim.domain()

        #expect(request.id == "6d2f8a41-3c7e-4b9a-a1d5-0e8c7f2b4a96")
        #expect(request.clientName == "Claude")
        #expect(request.redirectHost == "claude.ai")
        #expect(request.scopes == ["student:read", "materials:write", "profile:write", "personal:write"])
        #expect(request.offeredScopes == [.materials, .profile, .personal])
        #expect(request.origin == "Chrome · macOS · Feira de Santana")
        let fractional = Date.ISO8601FormatStyle(includingFractionalSeconds: true)
        #expect(request.expiresAt == (try Date("2026-10-02T13:05:00.000Z", strategy: fractional)))
    }

    @Test
    func unknownDeviceAndCityLeaveNoOriginAndUnknownScopesAreNotOffered() throws {
        let json = """
        {
          "id": "request-1",
          "client": { "name": "Assistente de Exemplo", "redirectHost": "example.invalid" },
          "scopes": ["student:read", "grades:write", "personal:write"],
          "city": null,
          "expiresAt": "2026-10-02T13:05:00Z"
        }
        """
        let request = try JSONDecoder().decode(ConnectRequestDTO.self, from: Data(json.utf8)).domain()

        #expect(request.origin == nil)
        #expect(request.offeredScopes == [.personal])
    }

    @Test
    func theAppSendsTheContractBodies() throws {
        let contract = try ConnectRequestsContract.load()

        #expect(try jsonObject(ConnectClaimBody(code: contract.claimBody.code)) == jsonObject(contract.claimBody))
        #expect(try jsonObject(ConnectApproveBody(scopes: ["student:read", "personal:write"])) == jsonObject(contract.approveBody))
    }

    @Test
    func theLiveRepositoryClaimsApprovesAndDenies() async throws {
        let contract = try ConnectRequestsContract.load()
        let envelope = try ConnectRequestsContract.claimEnvelope()
        let requests = LockIsolated<[APIRequest]>([])

        try await withDependencies {
            $0.apiClient.send = { request in
                requests.withValue { $0.append(request) }
                return request.path.hasSuffix("claim") ? envelope : Data(#"{"ok":true,"data":null}"#.utf8)
            }
        } operation: {
            let repository = ConnectRequestsRepository.liveValue
            let request = try await repository.claim(contract.claimBody.code)
            #expect(request == (try contract.claim.domain()))
            try await repository.approve(request.id, contract.approveBody.scopes)
            try await repository.deny(request.id)
        }

        let sent = requests.value
        #expect(sent.map(\.method) == ["POST", "POST", "POST"])
        #expect(sent.map(\.path) == [
            "api/connect-requests/claim",
            "api/connect-requests/6d2f8a41-3c7e-4b9a-a1d5-0e8c7f2b4a96/approve",
            "api/connect-requests/6d2f8a41-3c7e-4b9a-a1d5-0e8c7f2b4a96/deny",
        ])
        #expect(sent.allSatisfy { $0.authorization == .session })
        #expect(sent.allSatisfy { !$0.path.contains(contract.claimBody.code) })
        #expect(try JSONDecoder().decode(ConnectClaimBody.self, from: #require(sent[0].body)) == contract.claimBody)
        #expect(try JSONDecoder().decode(ConnectApproveBody.self, from: #require(sent[1].body)) == contract.approveBody)
        #expect(sent[2].body == nil)
    }

    @Test(arguments: [
        (404, ConnectRequestError.expired),
        (409, .claimedByAnother),
        (429, .rateLimited),
        (500, .connection),
    ])
    func serverStatusesMapToWhatTheScreenTells(status: Int, expected: ConnectRequestError) async throws {
        await withDependencies {
            $0.apiClient.send = { _ in throw APIError.server(status: status, message: nil) }
        } operation: {
            await #expect(throws: expected) {
                _ = try await ConnectRequestsRepository.liveValue.claim("synthetic-connect-code-not-for-real-use-001")
            }
            await #expect(throws: expected) {
                try await ConnectRequestsRepository.liveValue.approve("request-1", ["student:read"])
            }
        }
    }

    @Test
    func aTransportFailureIsAConnectionError() async {
        await withDependencies {
            $0.apiClient.send = { _ in throw URLError(.notConnectedToInternet) }
        } operation: {
            await #expect(throws: ConnectRequestError.connection) {
                try await ConnectRequestsRepository.liveValue.deny("request-1")
            }
        }
    }
}
