import Testing

@testable import UNESKit

/// The URL is a wire contract composed by the backend, so this and the
/// Android parser table must agree.
struct DeeplinksTests {
    @Test
    func tabHostsResolveToTheirTabs() {
        #expect(Deeplinks.parse("unes://home") == .tab(.home))
        #expect(Deeplinks.parse("unes://schedule") == .tab(.schedule))
        #expect(Deeplinks.parse("unes://classes") == .tab(.classes))
        #expect(Deeplinks.parse("unes://messages") == .tab(.messages))
        #expect(Deeplinks.parse("unes://me") == .tab(.me))
    }

    @Test
    func calendarResolvesToTheCalendarRoute() {
        #expect(Deeplinks.parse("unes://calendar") == .calendar)
        #expect(Deeplinks.parse("UNES://Calendar") == .calendar)
    }

    @Test
    func assistantsResolvesToTheAssistantsRoute() {
        #expect(Deeplinks.parse("unes://assistants") == .assistants)
        #expect(Deeplinks.parse("UNES://Assistants") == .assistants)
        #expect(Deeplinks.parse("unes://assistants/") == .assistants)
        #expect(Deeplinks.parse("unes://assistants?utm=push") == .assistants)
        #expect(Deeplinks.parse("unes://assistants/0b8f6c1e") == nil)
    }

    @Test
    func schemeAndHostAreCaseInsensitiveIdsAreNot() {
        #expect(Deeplinks.parse("UNES://Messages") == .tab(.messages))
        #expect(Deeplinks.parse("unes://messages/AbC") == .message(id: "AbC"))
    }

    @Test
    func trailingSlashStillResolvesTheTab() {
        #expect(Deeplinks.parse("unes://messages/") == .tab(.messages))
    }

    @Test
    func messageDetailCarriesTheId() {
        #expect(
            Deeplinks.parse("unes://messages/0d4e9a52-77aa-4e2e-9646-c7a5599e6d2b")
                == .message(id: "0d4e9a52-77aa-4e2e-9646-c7a5599e6d2b")
        )
    }

    @Test
    func materialsDisciplineShelfCarriesTheDisciplineId() {
        #expect(
            Deeplinks.parse("unes://materials/discipline/6f1a2b3c-4d5e-6f70-8192-a3b4c5d6e7f8")
                == .materialsDiscipline(disciplineId: "6f1a2b3c-4d5e-6f70-8192-a3b4c5d6e7f8")
        )
    }

    @Test
    func materialDetailCarriesTheMaterialId() {
        #expect(
            Deeplinks.parse("unes://materials/6f1a2b3c-4d5e-6f70-8192-a3b4c5d6e7f8")
                == .material(id: "6f1a2b3c-4d5e-6f70-8192-a3b4c5d6e7f8")
        )
    }

    @Test
    func theLiveActivityTapResolvesToTheFollowedBus() {
        #expect(Deeplinks.parse(Deeplinks.commuteFollowURL.absoluteString) == .commuteFollow)
        #expect(Deeplinks.parse("unes://commute") == nil)
        #expect(Deeplinks.parse("unes://commute/follow/087") == nil)
    }

    @Test
    func queryParamsAreIgnored() {
        #expect(Deeplinks.parse("unes://materials/mat-1?utm=push") == .material(id: "mat-1"))
    }

    @Test
    func fragmentIsIgnored() {
        #expect(Deeplinks.parse("unes://messages/abc#section") == .message(id: "abc"))
    }

    @Test
    func unknownShapesAreDropped() {
        #expect(Deeplinks.parse("unes://materials") == nil)
        #expect(Deeplinks.parse("unes://settings") == nil)
        #expect(Deeplinks.parse("unes://messages/a/b") == nil)
        #expect(Deeplinks.parse("unes://materials/discipline/a/b") == nil)
        #expect(Deeplinks.parse("unes://") == nil)
        #expect(Deeplinks.parse("") == nil)
    }

    @Test
    func theSignInPageQRCodeCarriesItsCode() {
        let code = "synthetic-connect-code-not-for-real-use-001"
        #expect(Deeplinks.parse("https://unes.forcetower.dev/oauth/connect/\(code)") == .connect(code: code))
        #expect(Deeplinks.parse("HTTPS://UNES.forcetower.dev/OAuth/Connect/\(code)") == .connect(code: code))
        #expect(Deeplinks.parse("https://unes.forcetower.dev/oauth/connect/\(code)/") == .connect(code: code))
        #expect(Deeplinks.parse("https://unes.forcetower.dev/oauth/connect/\(code)?src=qr#top") == .connect(code: code))
        #expect(
            Deeplinks.parse("https://unes.forcetower.dev/oauth/connect/AbC_def-0123456789")
                == .connect(code: "AbC_def-0123456789")
        )
    }

    @Test
    func anyOtherWebLinkIsNotOurs() {
        let code = "synthetic-connect-code-not-for-real-use-001"
        #expect(Deeplinks.parse("https://unes.forcetower.dev/assistentes") == nil)
        #expect(Deeplinks.parse("https://unes.forcetower.dev/connect/\(code)") == nil)
        #expect(Deeplinks.parse("https://unes.forcetower.dev/oauth/connect") == nil)
        #expect(Deeplinks.parse("https://unes.forcetower.dev/oauth/\(code)") == nil)
        #expect(Deeplinks.parse("https://unes.forcetower.dev/oauth/authorize/\(code)") == nil)
        #expect(Deeplinks.parse("https://unes.forcetower.dev/oauth/connect/\(code)/extra") == nil)
        #expect(Deeplinks.parse("https://evil.example.invalid/oauth/connect/\(code)") == nil)
        #expect(Deeplinks.parse("https://unes.forcetower.dev.example.invalid/oauth/connect/\(code)") == nil)
        #expect(Deeplinks.parse("http://unes.forcetower.dev/oauth/connect/\(code)") == nil)
        #expect(Deeplinks.parse("unes://oauth/connect/\(code)") == nil)
    }

    @Test
    func aConnectCodeOutsideItsAlphabetOrLengthIsDropped() {
        let base = "https://unes.forcetower.dev/oauth/connect/"
        #expect(Deeplinks.parse(base + "tooShort123") == nil)
        #expect(Deeplinks.parse(base + String(repeating: "a", count: 129)) == nil)
        #expect(Deeplinks.parse(base + String(repeating: "a", count: 128)) != nil)
        #expect(Deeplinks.parse(base + "has.a.dot.in.the.code.here") == nil)
        #expect(Deeplinks.parse(base + "has%20a%20space%20in%20it") == nil)
        #expect(Deeplinks.parse(base + "acentuação-não-vale-aqui") == nil)
    }

    @Test
    func otherSchemesAreNotOurs() {
        #expect(Deeplinks.parse("https://messages/abc") == nil)
        #expect(Deeplinks.parse("unes:messages") == nil)
    }
}
