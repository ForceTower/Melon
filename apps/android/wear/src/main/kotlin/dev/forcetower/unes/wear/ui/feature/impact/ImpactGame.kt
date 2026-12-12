package dev.forcetower.unes.wear.ui.feature.impact

import kotlin.math.max
import kotlin.random.Random

internal class ImpactGame(
    best: Int,
    private val levels: List<ImpactLevel> = ImpactData.levels,
    private val random: Random = Random.Default,
) {
    enum class Phase { Intro, Playing, GameOver }

    sealed interface Event {
        data object Started : Event

        data object BonusFired : Event

        data object LifeLost : Event

        data class GameEnded(
            val newRecord: Boolean,
        ) : Event
    }

    class Player {
        var x = 3
        var y = 20
        var lives = 3
        var score = 0
        var bonus = 3
        var weapon = WEAPON_MISSILE

        // Frames of spawn protection left; the ship blinks and takes no damage.
        var protection = 50
    }

    private class Shot(
        var x: Int,
        var y: Int,
        val velocity: Int,
        val fromPlayer: Boolean,
        val kind: Int,
        var damage: Int,
        val width: Int,
        val height: Int,
    ) {
        var dead = false
        var hitPlayer = false
    }

    private class ActiveEnemy(
        val id: Int,
        var x: Int,
        var y: Int,
        val type: ImpactEnemyType,
        val width: Int,
        val height: Int,
        var lives: Int,
        var moveDir: Int,
        var cooldown: Int,
    ) {
        val maxLives = lives
        var animState = 0

        // Cleared on death so the explosion doesn't drift.
        var movesUp = type.movesUp
        var movesDown = type.movesDown
    }

    private class SceneryItem(
        var x: Int,
        val model: Int,
    )

    var phase = Phase.Intro
        private set
    var player = Player()
        private set
    var level = 0
        private set
    var best = best
        private set
    var newRecord = false
        private set
    var inverted = false
        private set

    // Bumped whenever the game repositions the ship, so the input can re-sync.
    var shipResets = 0
        private set

    val pixels = BooleanArray(SCREEN_WIDTH * SCREEN_HEIGHT)

    private val events = mutableListOf<Event>()
    private val shots = mutableListOf<Shot>()
    private val enemies = mutableListOf<ActiveEnemy>()
    private var sceneryItems = mutableListOf<SceneryItem>()
    private var moveScene = true
    private var animPulse = false
    private var shootTimer = 0
    private var bossId: Int? = null
    private var nextEnemyId = 0
    private var introPhase = 12
    private var introHold = 3

    val bossHealth: Float?
        get() {
            val boss = enemies.firstOrNull { it.id == bossId } ?: return null
            if (boss.lives <= 0 || boss.x >= SCREEN_WIDTH) return null
            return boss.lives.toFloat() / boss.maxLives
        }

    val acceptsShipInput: Boolean
        get() = phase == Phase.Playing && enemies.isNotEmpty()

    fun drainEvents(): List<Event> {
        val drained = events.toList()
        events.clear()
        return drained
    }

    fun tap() {
        when (phase) {
            Phase.Intro, Phase.GameOver -> startPlay()
            Phase.Playing -> {
                if (player.bonus <= 0) return
                addShot(
                    x = player.x + 9,
                    y = if (player.weapon == WEAPON_WALL) 5 else player.y + 2,
                    velocity = if (player.weapon == WEAPON_BEAM) 0 else 2,
                    fromPlayer = true,
                    kind = player.weapon,
                )
                player.bonus -= 1
                events += Event.BonusFired
            }
        }
    }

    // The tick clamps this into the level's playable band.
    fun setShipY(y: Int) {
        if (!acceptsShipInput) return
        player.y = y.coerceIn(0, SCREEN_HEIGHT - 1)
    }

    fun tick() {
        pixels.fill(false)
        inverted = false
        when (phase) {
            Phase.Intro -> tickIntro()
            Phase.Playing -> tickPlay()
            Phase.GameOver -> Unit
        }
    }

    private fun startPlay() {
        phase = Phase.Playing
        level = 0
        player = Player()
        newRecord = false
        shots.clear()
        sceneryItems.clear()
        moveScene = true
        shootTimer = 0
        spawnLevel(0)
        shipResets += 1
        events += Event.Started
    }

    private fun spawnLevel(index: Int) {
        enemies.clear()
        levels[index].spawns.forEach(::addEnemy)
        // A level's boss is its last spawn, with far more lives than any grunt.
        bossId = enemies.lastOrNull()?.takeIf { it.maxLives >= BOSS_MIN_LIVES }?.id
    }

    private fun addEnemy(spawn: ImpactSpawn) {
        val type = ImpactData.enemies[spawn.enemy] ?: return
        val model = ImpactData.objects[type.model] ?: return
        enemies += ActiveEnemy(
            id = nextEnemyId,
            x = spawn.x,
            y = spawn.y,
            type = type,
            width = model.width,
            height = model.height,
            lives = type.lives,
            moveDir = spawn.direction,
            cooldown = type.shotTime,
        )
        nextEnemyId += 1
    }

    private fun endGame() {
        newRecord = player.score > 0 && player.score > best
        best = max(best, player.score)
        phase = Phase.GameOver
        events += Event.GameEnded(newRecord)
    }

    private fun tickIntro() {
        draw(ImpactData.introUnes, x = 11, y = 12 - introPhase)
        draw(ImpactData.introImpact, x = 4, y = 24 + introPhase)
        drawOutlined(ImpactData.introShips, x = 56 - introPhase * 4, y = 20)
        if (introHold <= 0) return
        introHold -= 1
        if (introHold > 0) return
        introPhase -= 1
        if (introPhase <= 0) {
            startPlay()
        } else {
            introHold = if (introPhase == 1) TICKS_PER_SECOND else 2
        }
    }

    private fun tickPlay() {
        // Scenery hanging from the top shifts the playable band up.
        val openBand = levels[level].scenery?.upper != true
        val startLives = player.lives

        tickShots()
        if (enemies.isNotEmpty()) {
            val margin = if (player.protection > 0) 2 else 0
            val top = (if (openBand) 5 else 0) + margin
            val bottom = 36 + (if (openBand) 5 else 0) - margin
            player.y = player.y.coerceIn(top, bottom)
        } else {
            shots.clear()
            if (player.x > SCREEN_WIDTH) {
                player.x = 3
                player.y = 20
                shipResets += 1
                shootTimer = 0
                if (level + 1 >= levels.size) {
                    endGame()
                    return
                }
                level += 1
                spawnLevel(level)
                sceneryItems.clear()
                moveScene = true
            } else {
                val outY = if (openBand) 10 else 31
                when {
                    player.y < outY -> player.y += 1
                    player.y > outY -> player.y -= 1
                    else -> player.x += 3
                }
            }
        }

        if (player.protection > 0) {
            val blink = (player.protection / 2) % 2
            ImpactData.objects[ImpactData.SHIELD_MODEL + blink]?.let { draw(it, player.x - 2, player.y - 2) }
        } else {
            draw(ImpactData.playerShip, player.x, player.y)
        }

        if (shootTimer > 0) shootTimer -= 1
        if (enemies.isNotEmpty() && shootTimer == 0) {
            addShot(x = player.x + 9, y = player.y + 3, velocity = 2, fromPlayer = true, kind = WEAPON_CANNON)
            shootTimer = 4
        }

        animPulse = !animPulse
        tickEnemies()
        tickScenery()

        inverted = levels[level].inverted
        if (inverted) {
            for (index in pixels.indices) pixels[index] = !pixels[index]
        }

        if (player.protection > 0) player.protection -= 1
        if (player.lives <= 0) {
            endGame()
        } else if (player.lives != startLives) {
            player.x = 3
            player.y = 20
            player.protection = 50
            shipResets += 1
            events += Event.LifeLost
        }
    }

    private fun addShot(
        x: Int,
        y: Int,
        velocity: Int,
        fromPlayer: Boolean,
        kind: Int,
    ) {
        val (width, height) = SHOT_SIZE[kind]
        shots += Shot(x, y, velocity, fromPlayer, kind, SHOT_DAMAGE[kind], width, height)
    }

    private fun tickShots() {
        for (shot in shots) {
            shot.hitPlayer = !shot.fromPlayer && hitsPlayer(shot.x, shot.y, shot.width, shot.height)
            shot.x += shot.velocity
            if (shot.hitPlayer && player.protection == 0) player.lives -= 1
        }
        for (shot in shots) {
            if (shot.dead) continue
            val other = shots.firstOrNull { candidate ->
                candidate !== shot &&
                    !candidate.dead &&
                    !(shot.fromPlayer && candidate.fromPlayer) &&
                    intersects(
                        shot.x,
                        shot.y,
                        shot.width,
                        shot.height,
                        candidate.x,
                        candidate.y,
                        candidate.width,
                        candidate.height,
                    )
            } ?: continue
            shot.damage -= 1
            other.damage -= 1
            if (other.damage <= 0) other.dead = true
        }
        shots.removeAll { it.dead || it.x < -2 || it.x > SCREEN_WIDTH - 1 || it.hitPlayer || it.damage <= 0 }
        for (shot in shots) {
            val sprite = if (shot.kind == WEAPON_CANNON) {
                ImpactData.shot
            } else {
                ImpactData.objects[ImpactData.BONUS_SHOT_MODEL + shot.kind - 1]
            }
            sprite?.let { draw(it, shot.x, shot.y) }
        }
    }

    private fun tickEnemies() {
        var index = 0
        while (index < enemies.size) {
            val enemy = enemies[index]
            var alive = enemy.lives > 0
            val inScreen = enemy.x <= 60
            // The boss arrived, so the scenery halts.
            if (index == enemies.lastIndex && inScreen) moveScene = false
            if ((enemy.movesUp || enemy.movesDown) && (inScreen || enemy.type.movesOffScreen)) {
                if (enemy.moveDir == 1 && enemy.y == enemy.type.bottomBound) {
                    enemy.moveDir = if (enemy.movesUp) -1 else 0
                } else if (enemy.moveDir == -1 && enemy.y == enemy.type.topBound) {
                    enemy.moveDir = if (enemy.movesDown) 1 else 0
                }
                enemy.y += enemy.moveDir
            }
            if (!enemy.type.floats || !inScreen) enemy.x -= 1
            if (animPulse) enemy.animState = (enemy.animState + 1) % max(enemy.type.animCount, 1)

            if (alive) alive = takeShot(enemy)
            if (alive && hitsPlayer(enemy.x, enemy.y, enemy.width, enemy.height)) {
                alive = false
                if (enemy.type.isCarrier) {
                    val kind = random.nextInt(WEAPON_MISSILE, WEAPON_WALL + 1)
                    if (kind != player.weapon) {
                        player.bonus = 0
                        player.weapon = kind
                    }
                    // 3 missiles, 2 beams or 1 wall.
                    player.bonus += 4 - kind
                    enemy.lives = -2
                } else if (player.lives > 0 && player.protection == 0) {
                    player.lives -= 1
                }
            }

            if (enemy.x < -enemy.width || !alive) {
                enemy.lives -= 1
                if (enemy.lives == -3) {
                    enemies.removeAt(index)
                    continue
                }
                if (enemy.lives == -1 || enemy.lives == -2) {
                    val explosion = if (enemy.lives == -1) ImpactData.explosion1 else ImpactData.explosion2
                    draw(
                        explosion,
                        x = enemy.x + enemy.width / 2 - 3 - enemy.lives,
                        y = enemy.y + enemy.height / 2 - 2,
                    )
                }
            } else if (enemy.x < SCREEN_WIDTH) {
                ImpactData.objects[enemy.type.model + enemy.animState]?.let { draw(it, enemy.x, enemy.y) }
                if (enemy.type.shotTime > 0) {
                    enemy.cooldown -= 1
                    if (enemy.cooldown == 0) {
                        addShot(
                            x = enemy.x - 1,
                            y = enemy.y + enemy.height / 2,
                            velocity = -2,
                            fromPlayer = false,
                            kind = WEAPON_CANNON,
                        )
                        enemy.cooldown = enemy.type.shotTime
                    }
                }
            }
            index += 1
        }

        // Missiles home toward the nearest enemy ahead; beams live one frame.
        for (shot in shots) {
            if (shot.kind != WEAPON_MISSILE) continue
            val target = enemies.filter { it.x > shot.x }.minByOrNull { it.x }?.y ?: shot.y
            when {
                shot.y < target -> shot.y += 1
                shot.y > target -> shot.y -= 1
            }
        }
        shots.removeAll { it.kind == WEAPON_BEAM }
    }

    private fun takeShot(enemy: ActiveEnemy): Boolean {
        val shot = shots.firstOrNull { candidate ->
            candidate.fromPlayer &&
                !candidate.dead &&
                intersects(
                    candidate.x,
                    candidate.y,
                    candidate.width,
                    candidate.height,
                    enemy.x,
                    enemy.y,
                    enemy.width,
                    enemy.height,
                )
        } ?: return true
        if (enemy.type.isCarrier) {
            player.score += shot.damage * 5
            shot.dead = true
            return true
        }
        enemy.lives -= shot.damage
        player.score += 5
        if (enemy.lives < 0) {
            shot.damage = -enemy.lives
            enemy.lives = 0
        } else {
            shot.dead = true
        }
        if (enemy.lives > 0) return true
        player.score += 5
        enemy.movesUp = false
        enemy.movesDown = false
        return false
    }

    private fun tickScenery() {
        val scenery = levels[level].scenery
        var lastX = 0
        val kept = mutableListOf<SceneryItem>()
        for (item in sceneryItems) {
            if (moveScene) item.x -= 1
            val sprite = ImpactData.objects[item.model] ?: continue
            val y = if (scenery?.upper == true) 0 else SCREEN_HEIGHT - sprite.height
            // Terrain kills through protection.
            if (scenery?.soft != true && hitsPlayer(item.x, y, sprite.width, sprite.height)) player.lives -= 1
            if (item.x >= -sprite.width) {
                lastX = item.x + sprite.width
                draw(sprite, item.x, y)
                kept += item
            }
        }
        sceneryItems = kept
        if (scenery == null) return
        while (lastX < SCREEN_WIDTH) {
            val model = scenery.models.random(random)
            val sprite = ImpactData.objects[model] ?: return
            sceneryItems += SceneryItem(lastX, model)
            lastX += sprite.width
        }
    }

    private fun draw(
        sprite: ImpactSprite,
        x: Int,
        y: Int,
    ) {
        for (row in 0 until sprite.height) {
            val screenY = y + row
            if (screenY !in 0 until SCREEN_HEIGHT) continue
            for (column in 0 until sprite.width) {
                val screenX = x + column
                if (sprite.lit(column, row) && screenX in 0 until SCREEN_WIDTH) {
                    pixels[screenY * SCREEN_WIDTH + screenX] = true
                }
            }
        }
    }

    // A one-pixel cleared outline, for sprites that fly over other art.
    private fun drawOutlined(
        sprite: ImpactSprite,
        x: Int,
        y: Int,
    ) {
        for (row in 0 until sprite.height) {
            for (column in 0 until sprite.width) {
                if (!sprite.lit(column, row)) continue
                for (dy in -1..1) {
                    for (dx in -1..1) {
                        val screenX = x + column + dx
                        val screenY = y + row + dy
                        if (screenX in 0 until SCREEN_WIDTH && screenY in 0 until SCREEN_HEIGHT) {
                            pixels[screenY * SCREEN_WIDTH + screenX] = false
                        }
                    }
                }
            }
        }
        draw(sprite, x, y)
    }

    private fun hitsPlayer(
        x: Int,
        y: Int,
        width: Int,
        height: Int,
    ): Boolean = intersects(x, y, width, height, player.x, player.y, SHIP_WIDTH, SHIP_HEIGHT)

    private fun intersects(
        ax: Int,
        ay: Int,
        aw: Int,
        ah: Int,
        bx: Int,
        by: Int,
        bw: Int,
        bh: Int,
    ): Boolean = !(ax > bx + bw - 1 || ay > by + bh - 1 || ax + aw - 1 < bx || ay + ah - 1 < by)

    companion object {
        const val SCREEN_WIDTH = 84
        const val SCREEN_HEIGHT = 48
        const val TICKS_PER_SECOND = 18

        const val WEAPON_CANNON = 0
        const val WEAPON_MISSILE = 1
        const val WEAPON_BEAM = 2
        const val WEAPON_WALL = 3

        const val BOSS_MIN_LIVES = 20

        private const val SHIP_WIDTH = 10
        private const val SHIP_HEIGHT = 7

        // Per weapon kind: cannon, missile, beam, wall.
        private val SHOT_DAMAGE = listOf(1, 3, 10, 25)
        private val SHOT_SIZE = listOf(3 to 1, 5 to 3, SCREEN_WIDTH to 3, 1 to 43)
    }
}
