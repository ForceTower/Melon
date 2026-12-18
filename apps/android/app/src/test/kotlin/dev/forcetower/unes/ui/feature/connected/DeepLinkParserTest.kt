package dev.forcetower.unes.ui.feature.connected

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class DeepLinkParserTest {

    @Test
    fun `tab hosts resolve to their tabs`() {
        assertEquals(DeepLinkTarget.Tab(ConnectedTab.Overview), parseDeepLink("unes://home"))
        assertEquals(DeepLinkTarget.Tab(ConnectedTab.Schedule), parseDeepLink("unes://schedule"))
        assertEquals(DeepLinkTarget.Tab(ConnectedTab.Classes), parseDeepLink("unes://classes"))
        assertEquals(DeepLinkTarget.Tab(ConnectedTab.Messages), parseDeepLink("unes://messages"))
        assertEquals(DeepLinkTarget.Tab(ConnectedTab.Me), parseDeepLink("unes://me"))
    }

    @Test
    fun `scheme and host are case-insensitive, ids are not`() {
        assertEquals(DeepLinkTarget.Tab(ConnectedTab.Messages), parseDeepLink("UNES://Messages"))
        assertEquals(DeepLinkTarget.Message("AbC"), parseDeepLink("unes://messages/AbC"))
    }

    @Test
    fun `trailing slash still resolves the tab`() {
        assertEquals(DeepLinkTarget.Tab(ConnectedTab.Messages), parseDeepLink("unes://messages/"))
    }

    @Test
    fun `message detail carries the id`() {
        assertEquals(
            DeepLinkTarget.Message("0d4e9a52-77aa-4e2e-9646-c7a5599e6d2b"),
            parseDeepLink("unes://messages/0d4e9a52-77aa-4e2e-9646-c7a5599e6d2b"),
        )
    }

    @Test
    fun `materials discipline shelf carries the discipline id`() {
        assertEquals(
            DeepLinkTarget.MaterialsDiscipline("6f1a2b3c-4d5e-6f70-8192-a3b4c5d6e7f8"),
            parseDeepLink("unes://materials/discipline/6f1a2b3c-4d5e-6f70-8192-a3b4c5d6e7f8"),
        )
    }

    @Test
    fun `material detail carries the material id`() {
        assertEquals(
            DeepLinkTarget.MaterialDetail("6f1a2b3c-4d5e-6f70-8192-a3b4c5d6e7f8"),
            parseDeepLink("unes://materials/6f1a2b3c-4d5e-6f70-8192-a3b4c5d6e7f8"),
        )
    }

    @Test
    fun `query params are ignored`() {
        assertEquals(
            DeepLinkTarget.MaterialDetail("mat-1"),
            parseDeepLink("unes://materials/mat-1?utm=push"),
        )
    }

    @Test
    fun `reauth resolves to the credentials sheet target`() {
        assertEquals(DeepLinkTarget.Reauth, parseDeepLink("unes://reauth"))
        assertEquals(DeepLinkTarget.Reauth, parseDeepLink("UNES://REAUTH"))
        assertEquals(DeepLinkTarget.Reauth, parseDeepLink("unes://reauth?src=push"))
    }

    @Test
    fun `calendar resolves to the calendar target`() {
        assertEquals(DeepLinkTarget.Calendar, parseDeepLink("unes://calendar"))
        assertEquals(DeepLinkTarget.Calendar, parseDeepLink("UNES://Calendar"))
        assertEquals(DeepLinkTarget.Calendar, parseDeepLink("unes://calendar?src=reminder"))
    }

    @Test
    fun `assistants resolves to the assistants target`() {
        assertEquals(DeepLinkTarget.Assistants, parseDeepLink("unes://assistants"))
        assertEquals(DeepLinkTarget.Assistants, parseDeepLink("UNES://Assistants"))
        assertEquals(DeepLinkTarget.Assistants, parseDeepLink("unes://assistants/?src=site"))
        assertNull(parseDeepLink("unes://assistants/0b8f6c1e-2a4d-4e7b-9c1a-5d3e7f9a1b2c"))
    }

    @Test
    fun `the followed-bus notification resolves to its follow target`() {
        assertEquals(DeepLinkTarget.CommuteFollow(), parseDeepLink("unes://commute/follow"))
        assertNull(parseDeepLink("unes://commute"))
        assertNull(parseDeepLink("unes://commute/follow/087"))
    }

    @Test
    fun `the sign-in page's QR resolves to its connect code`() {
        val code = "synthetic-connect-code-not-for-real-use-001"
        assertEquals(DeepLinkTarget.Connect(code), parseDeepLink("https://unes.forcetower.dev/oauth/connect/$code"))
        assertEquals(DeepLinkTarget.Connect(code), parseDeepLink("HTTPS://UNES.forcetower.dev/OAuth/Connect/$code/"))
        assertEquals(
            DeepLinkTarget.Connect(code),
            parseDeepLink("https://unes.forcetower.dev/oauth/connect/$code?src=qr#x"),
        )
        assertEquals(code, parseConnectCode("https://unes.forcetower.dev/oauth/connect/$code"))
    }

    @Test
    fun `connect links from elsewhere or with a malformed code are not ours`() {
        val code = "synthetic-connect-code-not-for-real-use-001"
        val base = "https://unes.forcetower.dev/oauth/connect"
        assertNull(parseDeepLink("http://unes.forcetower.dev/oauth/connect/$code"))
        assertNull(parseDeepLink("unes://oauth/connect/$code"))
        assertNull(parseDeepLink("https://unes.forcetower.dev/connect/$code"))
        assertNull(parseDeepLink("https://unes.forcetower.dev/oauth/$code"))
        assertNull(parseDeepLink("https://unes.forcetower.dev.example.invalid/oauth/connect/$code"))
        assertNull(parseDeepLink("https://user@unes.forcetower.dev/oauth/connect/$code"))
        assertNull(parseDeepLink("https://unes.forcetower.dev:8443/oauth/connect/$code"))
        assertNull(parseDeepLink("https://unes.forcetower.dev/assistentes"))
        assertNull(parseDeepLink(base))
        assertNull(parseDeepLink("$base/$code/extra"))
        assertNull(parseDeepLink("$base/too-short"))
        assertNull(parseDeepLink("$base/${"a".repeat(129)}"))
        assertNull(parseDeepLink("$base/synthetic%2Fconnect%2Fcode%2F0001"))
    }

    @Test
    fun `unknown shapes are dropped`() {
        assertNull(parseDeepLink("unes://materials"))
        assertNull(parseDeepLink("unes://settings"))
        assertNull(parseDeepLink("unes://messages/a/b"))
        assertNull(parseDeepLink("unes://materials/discipline/a/b"))
        assertNull(parseDeepLink("unes://"))
        assertNull(parseDeepLink(""))
    }

    @Test
    fun `other schemes are not ours`() {
        assertNull(parseDeepLink("https://messages/abc"))
        assertNull(parseDeepLink("unes:messages"))
    }

    @Test
    fun `fragment is ignored`() {
        assertEquals(DeepLinkTarget.Message("abc"), parseDeepLink("unes://messages/abc#section"))
    }
}
