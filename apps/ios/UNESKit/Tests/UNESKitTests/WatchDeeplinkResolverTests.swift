import Testing

@testable import UNESKit

/// Resolved against the preview snapshot (messages wm1…wm5, disciplines
/// d1…d5 with codes ALGI/CALC/LPOO/FIS2/PROJ).
struct WatchDeeplinkResolverTests {
    @Test
    func tabHostsLandOnTheirWatchDestinations() {
        #expect(resolve("unes://home") == .root)
        #expect(resolve("unes://schedule") == .week)
        #expect(resolve("unes://classes") == .root)
        #expect(resolve("unes://messages") == .messages)
        #expect(resolve("unes://me") == .root)
    }

    @Test
    func mirroredMessageLandsOnItsDetail() {
        #expect(resolve("unes://messages/wm2") == .message(id: "wm2"))
    }

    @Test
    func unmirroredMessageFallsBackToTheInbox() {
        #expect(resolve("unes://messages/not-mirrored") == .messages)
    }

    @Test
    func materialRoutesAreAPlainOpen() {
        #expect(resolve("unes://materials/mat-1") == .root)
        #expect(resolve("unes://materials/discipline/d1") == .root)
    }

    @Test
    func assistantsIsAPlainOpen() {
        // Connecting an assistant is a phone flow; the watch has no screen for it.
        #expect(WatchDeeplinkResolver.route(for: ["url": "unes://assistants"]) == .assistants)
        #expect(resolve("unes://assistants") == .root)
        #expect(WatchDeeplinkResolver.resolve(.assistants, snapshot: nil) == .root)
        #expect(!WatchDeeplinkResolver.needsSnapshot(.assistants))
    }

    @Test
    func aConnectLinkIsAPlainOpen() {
        let route = IntentRoute.connect(code: "synthetic-connect-code-not-for-real-use-001")
        #expect(WatchDeeplinkResolver.resolve(route, snapshot: nil) == .root)
        #expect(!WatchDeeplinkResolver.needsSnapshot(route))
    }

    @Test
    func gradePushDataRefinesClassesToTheDiscipline() {
        let route = WatchDeeplinkResolver.route(for: [
            "url": "unes://classes", "kind": "grade_added", "disciplineCode": "CALC",
        ])
        #expect(route == .classesDiscipline(code: "CALC"))
        #expect(WatchDeeplinkResolver.resolve(route!, snapshot: .preview()) == .discipline(id: "d2"))
    }

    @Test
    func disciplineCodeIsTrimmedButNeverFuzzyMatched() {
        let route = WatchDeeplinkResolver.route(for: ["url": "unes://classes", "disciplineCode": " CALC "])
        #expect(route == .classesDiscipline(code: "CALC"))
        #expect(
            WatchDeeplinkResolver.resolve(.classesDiscipline(code: "calc"), snapshot: .preview())
                == .root
        )
    }

    @Test
    func unmatchedDisciplineCodeFallsBackToRoot() {
        #expect(
            WatchDeeplinkResolver.resolve(.classesDiscipline(code: "NOPE"), snapshot: .preview())
                == .root
        )
    }

    @Test
    func emptyDisciplineCodeStaysOnTheClassesTab() {
        let route = WatchDeeplinkResolver.route(for: ["url": "unes://classes", "disciplineCode": " "])
        #expect(route == .tab(.classes))
    }

    @Test
    func disciplineCodeOnlyRefinesTheClassesHost() {
        let route = WatchDeeplinkResolver.route(for: ["url": "unes://schedule", "disciplineCode": "CALC"])
        #expect(route == .tab(.schedule))
    }

    @Test
    func payloadsWithoutARouteAreDropped() {
        #expect(WatchDeeplinkResolver.route(for: [:]) == nil)
        #expect(WatchDeeplinkResolver.route(for: ["kind": "lecture_added", "disciplineCode": "CALC"]) == nil)
        #expect(WatchDeeplinkResolver.route(for: ["url": "unes://nope"]) == nil)
    }

    @Test
    func reauthParsesButHasNowhereToGoOnTheWatch() {
        // The credentials push routes everywhere, but only the phone has a
        // password field — the watch just opens Hoje.
        let route = WatchDeeplinkResolver.route(for: ["url": "unes://reauth"])
        #expect(route == .reauth)
        #expect(WatchDeeplinkResolver.needsSnapshot(.reauth) == false)
        #expect(WatchDeeplinkResolver.resolve(.reauth, snapshot: nil) == .root)
    }

    @Test
    func defensiveRoutesResolveToRoot() {
        #expect(
            WatchDeeplinkResolver.resolve(
                .discipline(semesterId: "s1", disciplineId: "d1"), snapshot: .preview()
            ) == .root
        )
    }

    @Test
    func nilSnapshotResolvesContentRoutesToTheirFallbacks() {
        #expect(WatchDeeplinkResolver.resolve(.message(id: "wm1"), snapshot: nil) == .messages)
        #expect(WatchDeeplinkResolver.resolve(.classesDiscipline(code: "CALC"), snapshot: nil) == .root)
    }

    @Test
    func onlyContentRoutesNeedTheSnapshot() {
        #expect(WatchDeeplinkResolver.needsSnapshot(.message(id: "x")))
        #expect(WatchDeeplinkResolver.needsSnapshot(.classesDiscipline(code: "X")))
        #expect(!WatchDeeplinkResolver.needsSnapshot(.tab(.home)))
        #expect(!WatchDeeplinkResolver.needsSnapshot(.tab(.messages)))
        #expect(!WatchDeeplinkResolver.needsSnapshot(.material(id: "x")))
        #expect(!WatchDeeplinkResolver.needsSnapshot(.materialsDiscipline(disciplineId: "x")))
        #expect(!WatchDeeplinkResolver.needsSnapshot(.discipline(semesterId: "s", disciplineId: "d")))
    }

    @Test
    func awaitedMessageUpgradesTheInboxOnceItLands() {
        #expect(
            WatchDeeplinkResolver.upgradedPath(awaiting: "wm1", from: [.messages], snapshot: .preview())
                == [.messages, .message("wm1")]
        )
        #expect(
            WatchDeeplinkResolver.upgradedPath(awaiting: "not-mirrored", from: [.messages], snapshot: .preview())
                == nil
        )
    }

    /// The deeplink waits on the inbox it opened; a refresh landing after the
    /// user moved on must not pull them back.
    @Test
    func awaitedMessageNeverUpgradesAScreenTheUserNavigatedTo() {
        let elsewhere: [[WatchRoute]] = [[], [.week], [.discipline("d1")], [.messages, .message("wm2")], [.spaceImpact]]
        for path in elsewhere {
            #expect(WatchDeeplinkResolver.upgradedPath(awaiting: "wm1", from: path, snapshot: .preview()) == nil)
        }
    }

    private func resolve(_ url: String) -> WatchDeeplinkDestination? {
        Deeplinks.parse(url).map { WatchDeeplinkResolver.resolve($0, snapshot: .preview()) }
    }
}
