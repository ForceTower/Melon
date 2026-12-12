package dev.forcetower.unes.wear.sync

import dev.forcetower.unes.wear.link.PhoneAccount
import dev.forcetower.unes.wear.sync.WatchSessionHandoff.Step
import kotlin.test.Test
import kotlin.test.assertEquals

internal class WatchSessionHandoffTest {
    private val phoneUser = PhoneAccount.SignedIn("user-1")

    @Test
    fun `a signed out phone clears whatever the watch holds`() {
        assertEquals(Step.Clear, step(PhoneAccount.SignedOut, stored = "user-1"))
        assertEquals(Step.Keep, step(PhoneAccount.SignedOut, stored = null))
    }

    @Test
    fun `a watch without a session asks the phone for one`() {
        assertEquals(Step.Request, step(phoneUser, stored = null))
        assertEquals(Step.Request, step(PhoneAccount.Unknown, stored = null))
    }

    @Test
    fun `a live session for the phone's account is kept`() {
        assertEquals(Step.Keep, step(phoneUser, stored = "user-1"))
    }

    @Test
    fun `another account's session is cleared before asking again`() {
        assertEquals(Step.ClearAndRequest, step(phoneUser, stored = "user-2"))
    }

    @Test
    fun `a session whose refresh died is replaced without losing the mirror`() {
        assertEquals(Step.Request, step(phoneUser, stored = "user-1", invalidated = true))
        assertEquals(Step.Request, step(PhoneAccount.Unknown, stored = "user-1", invalidated = true))
    }

    @Test
    fun `a phone that never published its account leaves a live session alone`() {
        assertEquals(Step.Keep, step(PhoneAccount.Unknown, stored = "user-1"))
    }

    private fun step(
        phone: PhoneAccount,
        stored: String?,
        invalidated: Boolean = false,
    ) = WatchSessionHandoff.step(phone, stored, invalidated)
}
