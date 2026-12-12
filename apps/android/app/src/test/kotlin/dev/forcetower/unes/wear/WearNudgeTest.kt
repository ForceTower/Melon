package dev.forcetower.unes.wear

import dev.forcetower.melon.feature.overview.domain.model.OverviewMessagesTile
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals

internal class WearNudgeTest {
    private val inbox = OverviewMessagesTile(
        unreadCount = 2,
        lastSender = "Coordenação",
        lastPreview = "Prazo de rematrícula",
        lastTimestamp = "2026-10-02T13:00:00Z",
    )

    @Test
    fun `the same mirror state gives the same revision, so a restart is not a change`() {
        assertEquals(
            mirrorRevision("2026-10-02T12:00:00Z", inbox),
            mirrorRevision("2026-10-02T12:00:00Z", inbox.copy()),
        )
    }

    @Test
    fun `a new server sync, a new message and a read message each move the revision`() {
        val revision = mirrorRevision("2026-10-02T12:00:00Z", inbox)

        assertNotEquals(revision, mirrorRevision("2026-10-02T12:30:00Z", inbox))
        assertNotEquals(
            revision,
            mirrorRevision("2026-10-02T12:00:00Z", inbox.copy(lastTimestamp = "2026-10-02T13:05:00Z")),
        )
        assertNotEquals(revision, mirrorRevision("2026-10-02T12:00:00Z", inbox.copy(unreadCount = 1)))
    }

    @Test
    fun `a signed out phone has a revision of its own`() {
        val signedOut =
            OverviewMessagesTile(unreadCount = 0, lastSender = null, lastPreview = null, lastTimestamp = null)

        assertNotEquals(mirrorRevision(null, signedOut), mirrorRevision("2026-10-02T12:00:00Z", inbox))
    }
}
