import ComposableArchitecture
import Foundation
import Testing

@testable import UNESKit

/// `contracts/v1/connected-apps.json`: its `list` is the `data` of
/// `GET api/connected-apps`.
private struct ConnectedAppsContract: Decodable {
    let list: ConnectedAppsDTO

    static func load() throws -> ConnectedAppsContract {
        var root = URL(fileURLWithPath: #filePath)
        for _ in 0..<6 { root.deleteLastPathComponent() }
        let data = try Data(contentsOf: root.appending(path: "contracts/v1/connected-apps.json"))
        return try JSONDecoder().decode(ConnectedAppsContract.self, from: data)
    }
}

struct ConnectedAppsContractTests {
    @Test
    func theListDecodesEveryConnection() throws {
        let apps = try ConnectedAppsContract.load().list.domain()

        #expect(apps.map(\.name) == ["Claude", "ChatGPT", "Google"])
        #expect(apps.map(\.id) == [
            "0b8f6c1e-2a4d-4e7b-9c1a-5d3e7f9a1b2c",
            "3f1d9a7c-6b2e-4c58-8a0d-1e4f7b9c2d6a",
            "9c4e2b7a-1d3f-4a6b-b5c8-7e0f2a4c6d8e",
        ])
        #expect(apps.map(\.extraPermissionCount) == [3, 0, 0])
        #expect(apps[0].scopes == ["student:read", "materials:write", "profile:write", "personal:write"])
    }

    @Test
    func instantsKeepTheirFractionalSecondsAndANullLastUse() throws {
        let apps = try ConnectedAppsContract.load().list.domain()
        let fractional = Date.ISO8601FormatStyle(includingFractionalSeconds: true)

        #expect(apps[0].connectedAt == (try Date("2026-10-01T19:51:33.965Z", strategy: fractional)))
        #expect(apps[0].lastRefreshedAt == (try Date("2026-10-02T11:02:10.000Z", strategy: fractional)))
        #expect(apps[2].lastRefreshedAt == nil)
    }

    @Test
    func anOlderServerWithoutScopesStillDecodes() throws {
        let json = """
        {
          "apps": [
            {
              "id": "app-1",
              "name": "Assistente de Exemplo",
              "connectedAt": "2026-10-01T19:51:33Z",
              "lastRefreshedAt": null,
              "clientUri": "https://example.invalid"
            }
          ]
        }
        """
        let apps = try JSONDecoder().decode(ConnectedAppsDTO.self, from: Data(json.utf8)).domain()

        #expect(apps.count == 1)
        #expect(apps[0].scopes.isEmpty)
        #expect(apps[0].extraPermissionCount == 0)
        #expect(apps[0].connectedAt == (try Date("2026-10-01T19:51:33Z", strategy: .iso8601)))
    }

    @Test
    func theLiveRepositoryReadsTheListAndDeletesOneConnection() async throws {
        let contract = try ConnectedAppsContract.load()
        let requests = LockIsolated<[APIRequest]>([])
        let envelope = try JSONSerialization.data(withJSONObject: [
            "ok": true,
            "message": NSNull(),
            "data": ["apps": contract.list.apps.map { app in
                [
                    "id": app.id,
                    "name": app.name,
                    "connectedAt": app.connectedAt,
                    "lastRefreshedAt": app.lastRefreshedAt ?? NSNull(),
                    "scopes": app.scopes ?? [],
                ] as [String: Any]
            }],
        ] as [String: Any])

        try await withDependencies {
            $0.apiClient.send = { request in
                requests.withValue { $0.append(request) }
                return envelope
            }
        } operation: {
            let repository = ConnectedAppsRepository.liveValue
            let apps = try await repository.list()
            #expect(apps == (try contract.list.domain()))
            try await repository.disconnect(apps[1].id)
        }

        #expect(requests.value.map(\.method) == ["GET", "DELETE"])
        #expect(requests.value.map(\.path) == [
            "api/connected-apps",
            "api/connected-apps/3f1d9a7c-6b2e-4c58-8a0d-1e4f7b9c2d6a",
        ])
        #expect(requests.value.allSatisfy { $0.authorization == .session })
    }
}
