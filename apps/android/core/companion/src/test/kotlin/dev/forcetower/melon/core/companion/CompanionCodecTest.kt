package dev.forcetower.melon.core.companion

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class CompanionCodecTest {
    @Test
    fun `account round trips signed in and signed out`() {
        val signedIn = CompanionAccount(userId = "user-1")
        assertEquals(signedIn, CompanionCodec.decodeAccount(CompanionCodec.encode(signedIn)))
        assertEquals(CompanionAccount(), CompanionCodec.decodeAccount(CompanionCodec.encode(CompanionAccount())))
    }

    @Test
    fun `session reply round trips`() {
        val reply = CompanionSessionReply(
            CompanionSession(
                accessToken = "access",
                refreshToken = "refresh",
                user = CompanionUser(id = "user-1", name = "Marina", imageUrl = null),
            ),
        )
        assertEquals(reply, CompanionCodec.decodeSessionReply(CompanionCodec.encode(reply)))
    }

    @Test
    fun `unlocks round trip and default to none`() {
        val unlocks = CompanionUnlocks(appIcons = listOf(CompanionUnlocks.NOW_SHIP_ICON))
        assertEquals(unlocks, CompanionCodec.decodeUnlocks(CompanionCodec.encode(unlocks)))
        assertEquals(CompanionUnlocks(), CompanionCodec.decodeUnlocks("{}".encodeToByteArray()))
    }

    @Test
    fun `fields added by a newer app are ignored`() {
        val bytes = """{"userId":"user-1","plan":"pro"}""".encodeToByteArray()
        assertEquals(CompanionAccount(userId = "user-1"), CompanionCodec.decodeAccount(bytes))
    }

    @Test
    fun `garbage decodes to null`() {
        assertNull(CompanionCodec.decodeSessionRequest("not json".encodeToByteArray()))
        assertNull(CompanionCodec.decodeSessionReply(ByteArray(0)))
    }
}
