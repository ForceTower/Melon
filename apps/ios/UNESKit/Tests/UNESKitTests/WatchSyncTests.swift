import ComposableArchitecture
import Foundation
import Testing

@testable import UNESKit

struct WatchSyncTests {
    /// 2026-04-16T12:00:00Z, inside the fixture semester.
    private static let now = Date(timeIntervalSince1970: 1_776_340_800)

    private static let mariana = Session(
        accessToken: "watch-access",
        refreshToken: "watch-refresh",
        user: SessionUser(id: "u1", name: "Mariana Souza", imageUrl: nil)
    )

    private static func minutesAgo(_ minutes: Double) -> Date {
        now.addingTimeInterval(-minutes * 60)
    }

    private static func snapshot(
        coefficient: Double,
        messageIds: [String],
        syncedAt: Date,
        messagesSyncedAt: Date?
    ) -> WatchSnapshot {
        WatchSnapshot(
            coefficient: coefficient,
            messages: messageIds.map {
                WatchSnapshot.Message(
                    id: $0, origin: .campus, body: "Aviso", senderName: "Reitoria UEFS",
                    receivedAt: syncedAt, unread: true
                )
            },
            syncedAt: syncedAt,
            messagesSyncedAt: messagesSyncedAt
        )
    }

    // MARK: Merge rule

    @Test
    func eachHalfKeepsWhicheverSideFetchedItLast() {
        let stored = Self.snapshot(
            coefficient: 7.0, messageIds: ["old"],
            syncedAt: Self.minutesAgo(1), messagesSyncedAt: Self.minutesAgo(9)
        )
        let incoming = Self.snapshot(
            coefficient: 8.0, messageIds: ["new"],
            syncedAt: Self.minutesAgo(5), messagesSyncedAt: Self.minutesAgo(2)
        )

        let merged = stored.merging(incoming)

        #expect(merged.coefficient == 7.0)
        #expect(merged.syncedAt == Self.minutesAgo(1))
        #expect(merged.messages.map(\.id) == ["new"])
        #expect(merged.messagesSyncedAt == Self.minutesAgo(2))
    }

    @Test
    func equalStampsTakeTheIncomingSide() {
        let stored = Self.snapshot(
            coefficient: 7.0, messageIds: ["m1"],
            syncedAt: Self.minutesAgo(1), messagesSyncedAt: Self.minutesAgo(1)
        )
        var incoming = stored
        incoming.coefficient = 8.0
        incoming.messages[0].unread = false

        #expect(stored.merging(incoming) == incoming)
    }

    @Test
    func anInboxNeverFetchedLosesToOneThatWas() {
        let stored = Self.snapshot(
            coefficient: 7.0, messageIds: ["m1"],
            syncedAt: Self.minutesAgo(5), messagesSyncedAt: Self.minutesAgo(5)
        )
        let incoming = Self.snapshot(coefficient: 8.0, messageIds: [], syncedAt: Self.minutesAgo(1), messagesSyncedAt: nil)

        let merged = stored.merging(incoming)

        #expect(merged.coefficient == 8.0)
        #expect(merged.messages.map(\.id) == ["m1"])
    }

    @Test
    func snapshotsGoStaleAfterAQuarterHour() {
        let fresh = Self.snapshot(coefficient: 7.0, messageIds: [], syncedAt: Self.minutesAgo(14), messagesSyncedAt: nil)
        let stale = Self.snapshot(coefficient: 7.0, messageIds: [], syncedAt: Self.minutesAgo(15), messagesSyncedAt: nil)

        #expect(!WatchSync.isStale(fresh, now: Self.now))
        #expect(WatchSync.isStale(stale, now: Self.now))
        #expect(WatchSync.isStale(nil, now: Self.now))
    }

    // MARK: Phone pushes

    @Test
    func anOlderPushFromTheSameAccountKeepsWhatTheWatchFetched() async throws {
        let store = try WatchStore.inMemory()
        let defaults = UserDefaults.inMemory
        defaults.set("u1", forKey: WatchSync.accountKey)
        try await store.apply(Self.snapshot(
            coefficient: 8.0, messageIds: ["m1"],
            syncedAt: Self.minutesAgo(1), messagesSyncedAt: Self.minutesAgo(1)
        ))

        await withDependencies {
            $0.watchStore = store
            $0.defaultAppStorage = defaults
        } operation: {
            await WatchSync.receive(phoneUserId: "u1", snapshot: Self.snapshot(
                coefficient: 7.0, messageIds: ["m1", "m2"],
                syncedAt: Self.minutesAgo(30), messagesSyncedAt: Self.now
            ))
        }

        let stored = try #require(try store.current())
        #expect(stored.coefficient == 8.0)
        #expect(stored.messages.map(\.id) == ["m1", "m2"])
    }

    @Test
    func anotherAccountsPushReplacesEverythingTheWatchHeld() async throws {
        let store = try WatchStore.inMemory()
        let database = try inMemoryDatabase()
        let mirror = MirrorStore(writer: database)
        let defaults = UserDefaults.inMemory
        defaults.set("u1", forKey: WatchSync.accountKey)
        try await store.apply(Self.snapshot(
            coefficient: 8.0, messageIds: ["m1"],
            syncedAt: Self.now, messagesSyncedAt: Self.now
        ))
        try await mirror.apply(semesters: [], snapshots: [], syncedAt: Self.now)

        // Older than what is stored: only the account, never the stamp, decides here.
        let pushed = Self.snapshot(
            coefficient: 6.0, messageIds: ["m9"],
            syncedAt: Self.minutesAgo(30), messagesSyncedAt: nil
        )
        await withDependencies {
            $0.watchStore = store
            $0.database = database
            $0.defaultAppStorage = defaults
        } operation: {
            await WatchSync.receive(phoneUserId: "u2", snapshot: pushed)
        }

        #expect(try store.current() == pushed)
        #expect(try await mirror.watchSnapshot(now: Self.now) == nil)
        #expect(defaults.string(forKey: WatchSync.accountKey) == "u2")
    }

    @Test
    func aSignedOutPhoneClearsTheWatchWhateverItPushed() async throws {
        let store = try WatchStore.inMemory()
        let defaults = UserDefaults.inMemory
        defaults.set("u1", forKey: WatchSync.accountKey)
        let snapshot = Self.snapshot(coefficient: 8.0, messageIds: ["m1"], syncedAt: Self.now, messagesSyncedAt: Self.now)
        try await store.apply(snapshot)

        try await withDependencies {
            $0.watchStore = store
            $0.database = try inMemoryDatabase()
            $0.defaultAppStorage = defaults
        } operation: {
            await WatchSync.receive(phoneUserId: nil, snapshot: snapshot)
        }

        #expect(try store.current() == nil)
        #expect(defaults.string(forKey: WatchSync.accountKey) == nil)
    }

    // MARK: Own fetch

    @Test
    func theWatchFetchesWithItsOwnSessionIntoItsMirror() async throws {
        let store = try WatchStore.inMemory()
        let database = try inMemoryDatabase()
        let defaults = UserDefaults.inMemory
        defaults.set("u1", forKey: WatchSync.accountKey)
        // The phone's last push: a semester the watch is about to outdate, an inbox it isn't.
        try await store.apply(Self.snapshot(
            coefficient: 1.0, messageIds: ["pushed"],
            syncedAt: Self.minutesAgo(40), messagesSyncedAt: Self.now.addingTimeInterval(60)
        ))

        let refreshed = await withDependencies {
            $0.watchStore = store
            $0.database = database
            $0.defaultAppStorage = defaults
            $0.sessionStore = .inMemory(initial: Self.mariana)
            $0.date = .constant(Self.now)
            $0.homeRepository = .liveValue
            $0.apiClient.send = { request in
                switch request.path {
                case "api/sync/semesters": Wire.semesterList
                case "api/sync/semesters/sem1": Wire.semesterPayload
                case "api/sync/messages": Wire.messages
                default: throw APIError.invalidResponse
                }
            }
        } operation: {
            await WatchSync.refresh()
        }

        #expect(refreshed)
        let stored = try #require(try store.current())
        #expect(stored.syncedAt == Self.now)
        #expect(stored.disciplines.map(\.code) == ["ALGI"])
        #expect(stored.messages.map(\.id) == ["pushed"])
        let mirrored = try #require(try await MirrorStore(writer: database).watchSnapshot(now: Self.now))
        #expect(mirrored.messages.map(\.id) == ["m1", "m2"])
        #expect(mirrored.messagesSyncedAt == Self.now)
    }

    @Test(arguments: [
        (session: nil, account: "u1", invalidated: false),
        (session: mariana, account: "u2", invalidated: false),
        (session: mariana, account: "u1", invalidated: true),
    ] as [(session: Session?, account: String, invalidated: Bool)])
    func nothingIsFetchedWithoutALiveSessionForThePhonesAccount(
        session: Session?,
        account: String,
        invalidated: Bool
    ) async throws {
        let defaults = UserDefaults.inMemory
        defaults.set(account, forKey: WatchSync.accountKey)
        defaults.set(invalidated, forKey: SessionInvalidation.storageKey)

        // The repository and API client stay unimplemented: reaching either fails the test.
        let refreshed = await withDependencies {
            $0.defaultAppStorage = defaults
            $0.sessionStore = .inMemory(initial: session)
        } operation: {
            await WatchSync.refresh()
        }

        #expect(!refreshed)
    }
}

private enum Wire {
    static let semesterList = Data("""
    {"ok":true,"data":{"semesters":[
      {"id":"sem1","platformId":1000,"code":"20261","description":"Semestre 2026.1",
       "startDate":"2026-01-01","endDate":"2026-12-31","track":null,"dirtyAt":null}
    ]}}
    """.utf8)

    static let semesterPayload = Data("""
    {"ok":true,"data":{
      "semester":{"id":"sem1","platformId":1000,"code":"20261","description":"Semestre 2026.1",
                  "startDate":"2026-01-01","endDate":"2026-12-31","track":null},
      "disciplines":[{"id":"d1","code":"ALGI","platformId":null,"name":"Algoritmos I","hours":60,"department":"DEXA","program":null}],
      "disciplineOffers":[{"id":"o1","disciplineId":"d1","semesterId":"sem1","platformId":null,"hours":60,"program":null}],
      "classes":[{"id":"c1","offerId":"o1","platformId":null,"groupName":"T01","type":"T","hours":60,"program":null}],
      "teachers":[{"id":"t1","platformId":null,"name":"Adriana Matos"}],
      "classTeachers":[{"classId":"c1","teacherId":"t1"}],
      "spaces":[{"id":"s1","platformId":null,"type":"Sala","campus":null,"location":"LC-03","modulo":null}],
      "allocations":[{"id":"a1","classId":"c1","spaceId":"s1","timePlatformId":null,"day":4,"startTime":"08:00:00","endTime":"10:00:00"}],
      "studentClasses":[{"id":"sc1","classId":"c1","finalGrade":null,"missedClasses":4,"resultDescription":null,
                         "approved":null,"underRevision":null,"wentToFinals":null,"resultSyncedAt":null}],
      "evaluations":[],
      "studentGrades":[{"id":"g1","studentClassId":"sc1","evaluationId":null,"platformId":null,"name":"Prova 1",
                        "nameShort":"P1","ordinal":1,"weight":null,"value":"8.5","date":"2026-04-01"}],
      "lectures":[],
      "lectureMaterials":[]
    }}
    """.utf8)

    static let messages = Data("""
    {"ok":true,"data":{"messages":[
      {"id":"m1","source":"sagres","platformId":null,"subject":"Aviso","content":"Aula cancelada amanhã.",
       "senderName":"Adriana Matos","senderType":null,"timestamp":"2026-04-15T18:22:11.123Z",
       "createdAt":"2026-04-15T18:22:12.000Z","read":false,"readAt":null,"starred":false,"scopes":[],"attachments":[]},
      {"id":"m2","source":"sagres","platformId":null,"subject":"Material","content":"Slides na plataforma.",
       "senderName":"João Pereira","senderType":null,"timestamp":"2026-04-14T09:10:00.000Z",
       "createdAt":"2026-04-14T09:10:01.000Z","read":true,"readAt":null,"starred":false,"scopes":[],"attachments":[]}
    ],"nextCursor":null}}
    """.utf8)
}
