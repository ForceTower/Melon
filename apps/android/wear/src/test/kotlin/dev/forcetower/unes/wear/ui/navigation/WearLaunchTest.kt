package dev.forcetower.unes.wear.ui.navigation

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

internal class WearLaunchTest {
    @Test
    fun `every launch round trips through its extras`() {
        val launches = listOf(
            WearLaunch.Today,
            WearLaunch.Week,
            WearLaunch.Messages,
            WearLaunch.Message("message-1"),
            WearLaunch.Discipline("offer-1"),
        )

        launches.forEach { launch ->
            assertEquals(launch, WearLaunch.parse(launch.destination, launch.argument))
        }
    }

    @Test
    fun `a deep screen opens with Hoje underneath`() {
        assertEquals(listOf(WearRoute.Today), WearLaunch.Today.backStack)
        assertEquals(listOf(WearRoute.Today, WearRoute.Week), WearLaunch.Week.backStack)
        assertEquals(
            listOf(WearRoute.Today, WearRoute.Messages, WearRoute.Message("message-1")),
            WearLaunch.Message("message-1").backStack,
        )
        assertEquals(
            listOf(WearRoute.Today, WearRoute.Discipline("offer-1")),
            WearLaunch.Discipline("offer-1").backStack,
        )
    }

    @Test
    fun `a plain launcher open keeps what the app was showing`() {
        assertNull(WearLaunch.parse(null, null))
        assertNull(WearLaunch.parse("somewhere-else", null))
    }

    @Test
    fun `a destination that lost its argument falls back to its list`() {
        assertEquals(WearLaunch.Messages, WearLaunch.parse("message", null))
        assertEquals(WearLaunch.Today, WearLaunch.parse("discipline", " "))
    }
}
