import Testing

@testable import UNESKit

struct WatchSessionHandoffTests {
    private static let mariana = Session(
        accessToken: "watch-access",
        refreshToken: "watch-refresh",
        user: SessionUser(id: "u1", name: "Mariana Souza", imageUrl: nil)
    )

    @Test
    func aMatchingLiveSessionIsKept() {
        #expect(WatchSessionHandoff.step(phoneUserId: "u1", stored: Self.mariana, invalidated: false) == .keep)
    }

    @Test
    func aSignedInPhoneIsAskedForTheFirstSession() {
        #expect(WatchSessionHandoff.step(phoneUserId: "u1", stored: nil, invalidated: false) == .request)
    }

    @Test
    func anAccountSwitchMissedWhileAwayReplacesTheSession() {
        // applicationContext keeps only the latest push, so the sign-out in between may never arrive.
        #expect(WatchSessionHandoff.step(phoneUserId: "u2", stored: Self.mariana, invalidated: false) == .request)
    }

    @Test
    func aDeadRefreshAsksForAFreshSession() {
        #expect(WatchSessionHandoff.step(phoneUserId: "u1", stored: Self.mariana, invalidated: true) == .request)
    }

    @Test
    func signingOutThePhoneClearsTheWatchSession() {
        #expect(WatchSessionHandoff.step(phoneUserId: nil, stored: Self.mariana, invalidated: false) == .clear)
        #expect(WatchSessionHandoff.step(phoneUserId: nil, stored: Self.mariana, invalidated: true) == .clear)
        #expect(WatchSessionHandoff.step(phoneUserId: nil, stored: nil, invalidated: false) == .keep)
    }
}
