package dev.forcetower.unes.wear.ui.feature.impact

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class ImpactDataTest {
    private fun type(spawn: ImpactSpawn) = assertNotNull(ImpactData.enemies[spawn.enemy], "enemy ${spawn.enemy}")

    private fun isBoss(type: ImpactEnemyType) = !type.isCarrier && type.lives >= ImpactGame.BOSS_MIN_LIVES

    @Test
    fun `every enemy frame exists and keeps its size`() {
        for ((id, type) in ImpactData.enemies) {
            val frames =
                List(type.animCount) { assertNotNull(ImpactData.objects[type.model + it], "enemy $id frame $it") }
            assertEquals(1, frames.map { it.width to it.height }.distinct().size, "enemy $id frames differ in size")
        }
    }

    @Test
    fun `the ship and its shield have the sizes the engine collides with`() {
        assertEquals(10 to 7, ImpactData.playerShip.width to ImpactData.playerShip.height)
        for (frame in 0..1) {
            val shield = assertNotNull(ImpactData.objects[ImpactData.SHIELD_MODEL + frame])
            assertEquals(14 to 11, shield.width to shield.height)
        }
        val sizes = (0..2).map { assertNotNull(ImpactData.objects[ImpactData.BONUS_SHOT_MODEL + it]) }
        assertEquals(listOf(5 to 3, ImpactGame.SCREEN_WIDTH to 3, 1 to 43), sizes.map { it.width to it.height })
    }

    @Test
    fun `the intro art fits the screen where the engine draws it`() {
        assertTrue(11 + ImpactData.introUnes.width <= ImpactGame.SCREEN_WIDTH)
        assertTrue(4 + ImpactData.introImpact.width <= ImpactGame.SCREEN_WIDTH)
        assertEquals(12, ImpactData.introImpact.height)
    }

    @Test
    fun `each level ends on its only boss`() {
        for ((index, level) in ImpactData.levels.withIndex()) {
            val types = level.spawns.map(::type)
            assertTrue(isBoss(types.last()), "level $index does not end on a boss")
            assertTrue(types.last().floats, "level $index boss would fly past")
            assertEquals(1, types.count(::isBoss), "level $index has more than one boss")
        }
    }

    @Test
    fun `moving enemies spawn inside the band they bounce in`() {
        for ((index, level) in ImpactData.levels.withIndex()) {
            for (spawn in level.spawns) {
                val type = type(spawn)
                if (!type.movesUp && !type.movesDown) continue
                assertTrue(spawn.y in type.topBound..type.bottomBound, "level $index spawn $spawn leaves its band")
                assertTrue(spawn.direction != 0, "level $index spawn $spawn never moves")
            }
        }
    }

    @Test
    fun `every enemy stays where the cannon can reach it`() {
        for ((index, level) in ImpactData.levels.withIndex()) {
            val upper = level.scenery?.upper == true
            // The rows the cannon covers as the ship moves through the level's band.
            val reach = if (upper) 3..39 else 8..44
            for (spawn in level.spawns) {
                val type = type(spawn)
                val height = assertNotNull(ImpactData.objects[type.model]).height
                val moves = type.movesUp || type.movesDown
                val top = if (moves) type.topBound else spawn.y
                val bottom = (if (moves) type.bottomBound else spawn.y) + height - 1
                assertTrue(top <= reach.last && bottom >= reach.first, "level $index spawn $spawn is out of reach")
                assertTrue(bottom < ImpactGame.SCREEN_HEIGHT, "level $index spawn $spawn leaves the screen")
            }
        }
    }

    @Test
    fun `scenery pieces exist`() {
        for (level in ImpactData.levels) {
            level.scenery?.models?.forEach { assertNotNull(ImpactData.objects[it], "scenery $it") }
        }
    }
}
