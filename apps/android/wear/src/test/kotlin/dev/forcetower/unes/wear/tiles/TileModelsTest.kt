package dev.forcetower.unes.wear.tiles

import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState.DONE
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState.LATER
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState.NEXT
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState.NOW
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import kotlin.test.Test
import kotlin.test.assertEquals

internal class TileModelsTest {
    @Test
    fun `a day of up to four classes shows all of them`() {
        assertEquals(listOf("1", "2", "3", "4"), rowsOf(DONE, DONE, NEXT, LATER))
        assertEquals(listOf("1", "2"), rowsOf(DONE, DONE))
        assertEquals(emptyList(), rowsOf())
    }

    @Test
    fun `a longer day starts at the first class still to come`() {
        assertEquals(listOf("2", "3", "4", "5"), rowsOf(DONE, NOW, LATER, LATER, LATER, LATER))
        assertEquals(listOf("1", "2", "3", "4"), rowsOf(NEXT, LATER, LATER, LATER, LATER))
    }

    @Test
    fun `the end of a longer day backs up to keep four rows`() {
        assertEquals(listOf("3", "4", "5", "6"), rowsOf(DONE, DONE, DONE, DONE, DONE, NEXT))
        assertEquals(listOf("2", "3", "4", "5"), rowsOf(DONE, DONE, DONE, DONE, DONE))
    }

    @Test
    fun `the unread line counts what is unread besides the message shown`() {
        assertEquals(UnreadSummary.AllRead, unreadSummary(0))
        assertEquals(UnreadSummary.OnlyThisOne, unreadSummary(1))
        assertEquals(UnreadSummary.More(others = 1), unreadSummary(2))
        assertEquals(UnreadSummary.More(others = 2), unreadSummary(3))
    }

    private fun rowsOf(vararg states: OverviewClassState): List<String> =
        dayTileRows(
            states.mapIndexed { index, state ->
                OverviewTodayItem(
                    classId = "${index + 1}",
                    offerId = "offer-${index + 1}",
                    code = "EXA854",
                    title = "Cálculo III",
                    startTime = "19:00:00",
                    endTime = "20:40:00",
                    roomLocation = "PA 204",
                    topic = null,
                    state = state,
                )
            },
        ).map { it.classId }
}
