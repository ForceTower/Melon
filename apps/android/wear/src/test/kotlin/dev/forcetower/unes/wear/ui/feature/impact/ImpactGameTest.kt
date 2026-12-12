package dev.forcetower.unes.wear.ui.feature.impact

import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ImpactGameTest {
    private val drone = 0
    private val carrier = 6
    private val warden = 7

    private fun game(
        vararg spawns: ImpactSpawn,
        best: Int = 0,
        scenery: ImpactScenery? = null,
    ) = ImpactGame(best = best, levels = listOf(ImpactLevel(spawns.toList(), scenery)), random = Random(7))

    private fun ImpactGame.run(ticks: Int) = repeat(ticks) { tick() }

    private fun ImpactGame.runUntil(
        limit: Int = 2_000,
        done: ImpactGame.() -> Boolean,
    ) {
        var ticks = 0
        while (!done() && ticks < limit) {
            tick()
            ticks += 1
        }
        assertTrue(done(), "condition not reached in $limit ticks")
    }

    @Test
    fun `the intro plays out and then the game starts by itself`() {
        val game = game(ImpactSpawn(x = 200, y = 20, enemy = drone))
        game.tick()
        assertEquals(ImpactGame.Phase.Intro, game.phase)
        assertTrue(game.pixels.any { it })

        game.runUntil { phase == ImpactGame.Phase.Playing }
        assertEquals(listOf<ImpactGame.Event>(ImpactGame.Event.Started), game.drainEvents())
    }

    @Test
    fun `a tap skips the intro`() {
        val game = game(ImpactSpawn(x = 200, y = 20, enemy = drone))
        game.tap()
        assertEquals(ImpactGame.Phase.Playing, game.phase)
        assertEquals(1, game.shipResets)
    }

    @Test
    fun `the cannon fires by itself and a kill scores a hit and a kill`() {
        val game = game(ImpactSpawn(x = 30, y = 20, enemy = drone))
        game.tap()
        game.runUntil { player.score > 0 }
        assertEquals(10, game.player.score)
    }

    @Test
    fun `clearing the last level ends the game on a new record`() {
        val game = game(ImpactSpawn(x = 30, y = 20, enemy = drone), best = 5)
        game.tap()
        game.runUntil { phase == ImpactGame.Phase.GameOver }

        assertEquals(10, game.best)
        assertTrue(game.newRecord)
        assertTrue(ImpactGame.Event.GameEnded(newRecord = true) in game.drainEvents())
    }

    @Test
    fun `a score below the best is not a record`() {
        val game = game(ImpactSpawn(x = 30, y = 20, enemy = drone), best = 500)
        game.tap()
        game.runUntil { phase == ImpactGame.Phase.GameOver }

        assertEquals(500, game.best)
        assertFalse(game.newRecord)
    }

    @Test
    fun `the ship is protected right after it spawns and loses a life to a crash afterwards`() {
        val protected = game(ImpactSpawn(x = 30, y = 30, enemy = drone))
        protected.tap()
        protected.setShipY(30)
        protected.run(40)
        assertEquals(3, protected.player.lives)

        val exposed = game(ImpactSpawn(x = 100, y = 30, enemy = drone), ImpactSpawn(x = 400, y = 8, enemy = drone))
        exposed.tap()
        exposed.run(60)
        exposed.drainEvents()
        // Below the drone's row, so the cannon misses it and the hull does not.
        exposed.setShipY(33)
        exposed.runUntil { player.lives < 3 }
        assertEquals(2, exposed.player.lives)
        assertTrue(ImpactGame.Event.LifeLost in exposed.drainEvents())
        assertEquals(50, exposed.player.protection)
    }

    @Test
    fun `losing every life ends the game`() {
        val game = game(ImpactSpawn(x = 900, y = 12, enemy = drone), scenery = ImpactScenery(models = listOf(2)))
        game.tap()
        game.runUntil {
            setShipY(40)
            phase == ImpactGame.Phase.GameOver
        }

        assertTrue(game.player.lives <= 0)
        assertTrue(ImpactGame.Event.GameEnded(newRecord = false) in game.drainEvents())
    }

    @Test
    fun `an enemy shot costs a ship that stays in its line a life`() {
        val game = game(ImpactSpawn(x = 100, y = 15, enemy = warden, direction = 1))
        game.tap()
        game.drainEvents()
        game.runUntil { player.lives < 3 }

        assertEquals(2, game.player.lives)
        assertTrue(ImpactGame.Event.LifeLost in game.drainEvents())
    }

    @Test
    fun `the bonus weapon spends a charge per tap and stops at none`() {
        val game = game(ImpactSpawn(x = 400, y = 8, enemy = drone))
        game.tap()
        game.drainEvents()
        repeat(5) { game.tap() }

        assertEquals(0, game.player.bonus)
        assertEquals(3, game.drainEvents().count { it == ImpactGame.Event.BonusFired })
    }

    @Test
    fun `crashing into the carrier re-arms the ship instead of hurting it`() {
        val game = game(ImpactSpawn(x = 100, y = 30, enemy = carrier), ImpactSpawn(x = 600, y = 8, enemy = drone))
        game.tap()
        game.run(60)
        repeat(3) { game.tap() }
        game.setShipY(34)
        game.runUntil { player.bonus > 0 }

        assertEquals(3, game.player.lives)
        assertEquals(4 - game.player.weapon, game.player.bonus)
    }

    @Test
    fun `the boss shows its health once it is on screen and the level ends when it dies`() {
        val game = game(ImpactSpawn(x = 100, y = 15, enemy = warden, direction = 1))
        game.tap()
        game.tick()
        assertNull(game.bossHealth)

        game.runUntil { bossHealth != null }
        assertEquals(1f, assertNotNull(game.bossHealth))

        game.runUntil(limit = 6_000) {
            if (phase == ImpactGame.Phase.Playing && player.bonus == 0 && bossHealth != null) setShipY(20)
            phase == ImpactGame.Phase.GameOver
        }
        assertTrue(game.player.score >= 30 * 5)
    }

    @Test
    fun `terrain kills through spawn protection unless it is soft`() {
        val hills = game(ImpactSpawn(x = 900, y = 12, enemy = drone), scenery = ImpactScenery(models = listOf(2)))
        hills.tap()
        hills.run(1)
        hills.setShipY(40)
        hills.run(1)
        assertEquals(2, hills.player.lives)

        val clouds = game(
            ImpactSpawn(x = 900, y = 12, enemy = drone),
            scenery = ImpactScenery(models = listOf(0), soft = true),
        )
        clouds.tap()
        clouds.run(3)
        clouds.setShipY(40)
        clouds.run(20)
        assertEquals(3, clouds.player.lives)
    }

    @Test
    fun `the ship only takes input while a level is being played`() {
        val game = game(ImpactSpawn(x = 30, y = 20, enemy = drone))
        assertFalse(game.acceptsShipInput)
        game.tap()
        assertTrue(game.acceptsShipInput)
        game.runUntil { !acceptsShipInput }
        val y = game.player.y
        game.setShipY(40)
        assertEquals(y, game.player.y)
    }
}
