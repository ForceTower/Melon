package dev.forcetower.unes.wear.ui.feature.impact

// Rows use `#` for lit pixels so the data reads as pixel art.
internal class ImpactSprite(
    rows: List<String>,
) {
    val width: Int = rows.firstOrNull()?.length ?: 0
    val height: Int = rows.size
    private val bits: BooleanArray

    init {
        require(rows.all { it.length == width }) { "sprite rows differ in width: $rows" }
        bits = BooleanArray(width * height) { rows[it / width][it % width] == '#' }
    }

    fun lit(
        column: Int,
        row: Int,
    ): Boolean = bits[row * width + column]
}

internal data class ImpactEnemyType(
    val model: Int,
    val lives: Int,
    val animCount: Int = 2,
    val floats: Boolean = false,
    val shotTime: Int = 0,
    val movesUp: Boolean = false,
    val movesDown: Boolean = false,
    val movesOffScreen: Boolean = false,
    val topBound: Int = 0,
    val bottomBound: Int = 0,
) {
    // Crashing into the carrier re-arms the player instead of hurting.
    val isCarrier: Boolean get() = lives == CARRIER_LIVES

    companion object {
        const val CARRIER_LIVES = 127
    }
}

internal data class ImpactSpawn(
    val x: Int,
    val y: Int,
    val enemy: Int,
    val direction: Int = 0,
)

internal data class ImpactScenery(
    val models: List<Int>,
    val upper: Boolean = false,
    val soft: Boolean = false,
)

internal data class ImpactLevel(
    val spawns: List<ImpactSpawn>,
    val scenery: ImpactScenery? = null,
    val inverted: Boolean = false,
)

internal object ImpactData {
    const val SHIELD_MODEL = 250
    const val BONUS_SHOT_MODEL = 252
    private const val SHIP_MODEL = 255

    private const val DRONE = 0
    private const val WAVER = 1
    private const val GUNNER = 2
    private const val MINE = 3
    private const val DART = 4
    private const val TURRET = 5
    private const val CARRIER = 6
    private const val WARDEN = 7
    private const val STATION = 8
    private const val WARDEN_PRIME = 9
    private const val DREADNOUGHT = 10
    private const val STATION_PRIME = 11
    private const val DREADNOUGHT_PRIME = 12

    private val wardenTop = listOf(
        "........########....",
        "......############..",
        "....###..#########..",
        "...##....##########.",
        "..##..##..##########",
        ".##..####..#####.###",
    )

    private val stationTop = listOf(
        "........######........",
        ".....############.....",
        "...####........####...",
        "..###....####....###..",
        ".###...########...###.",
        ".##...###....###...##.",
        "###..###..##..###..###",
    )

    private val dreadnoughtTop = listOf(
        "............########....",
        "........##############..",
        ".....##################.",
        "...####...##############",
        "..###......#############",
        ".###..###...######..####",
    )

    private val dreadnoughtCore = listOf(
        "#.....###....###########",
        "###.........############",
        "..####......############",
    )

    val objects: Map<Int, ImpactSprite> = mapOf(
        0 to sprite(
            "....####........",
            "..########..##..",
            ".##############.",
            "################",
            "################",
        ),
        1 to sprite(
            "...####.....",
            ".########...",
            "###########.",
            "############",
        ),
        2 to sprite(
            ".....##.......",
            "....####......",
            "...######..#..",
            "..########.##.",
            ".#############",
            "##############",
        ),
        3 to sprite(
            "...##.....",
            "..####.#..",
            ".########.",
            "##########",
        ),
        4 to sprite(
            "....###.....",
            "..#######.#.",
            "############",
        ),
        5 to sprite(
            "..#.#.#..",
            "..#####..",
            "...###...",
            "...#.#...",
            "...###...",
            "...#.#...",
            "...###...",
            "..#####..",
            ".#######.",
            "#########",
        ),
        6 to sprite(
            "#.#......#.#",
            "###......###",
            "###.####.###",
            "###.#..#.###",
            "############",
            "############",
        ),
        7 to sprite(
            "..#..#..",
            ".######.",
            "########",
        ),
        8 to sprite(
            "###########",
            "###########",
            ".#########.",
            "..#######..",
            "...#####...",
            "....###....",
            "....###....",
            ".....#.....",
        ),
        9 to sprite(
            "#########",
            ".#######.",
            "..#####..",
            "...###...",
            "....#....",
        ),
        10 to sprite(
            "#############",
            ".###.#####.#.",
            "..#...###....",
        ),
        20 to sprite(
            "..####..",
            ".######.",
            "##.##.##",
            "########",
            ".######.",
            "..#..#..",
        ),
        21 to sprite(
            "..####..",
            ".######.",
            "##.##.##",
            "########",
            ".######.",
            ".#....#.",
        ),
        22 to sprite(
            "#.......#",
            "##.###.##",
            ".#######.",
            "..##.##..",
            ".#######.",
            "##.###.##",
            "#.......#",
        ),
        23 to sprite(
            ".........",
            ".#.###.#.",
            "#########",
            "..##.##..",
            "#########",
            ".#.###.#.",
            ".........",
        ),
        24 to sprite(
            "....####..",
            "..#######.",
            ".##..#####",
            "######.###",
            "######.###",
            ".##..#####",
            "..#######.",
            "....####..",
        ),
        25 to sprite(
            "....####..",
            "..#######.",
            ".##..####.",
            "######.###",
            "######.###",
            ".##..####.",
            "..#######.",
            "....####..",
        ),
        26 to sprite(
            "...#...",
            ".#.#.#.",
            "..###..",
            "###.###",
            "..###..",
            ".#.#.#.",
            "...#...",
        ),
        27 to sprite(
            "#.....#",
            ".#.#.#.",
            "..###..",
            ".##.##.",
            "..###..",
            ".#.#.#.",
            "#.....#",
        ),
        28 to sprite(
            "....####...",
            "..#######.#",
            "###########",
            "..#######.#",
            "....####...",
        ),
        29 to sprite(
            "....####...",
            "..########.",
            "##########.",
            "..########.",
            "....####...",
        ),
        30 to sprite(
            "..#####..",
            ".##...##.",
            ".#..#..#.",
            "##.###.##",
            "####.####",
            "##.###.##",
            ".#..#..#.",
            ".##...##.",
            "..#####..",
        ),
        31 to sprite(
            "..#####..",
            ".##...##.",
            ".#.....#.",
            "##..#..##",
            "###.#.###",
            "##..#..##",
            ".#.....#.",
            ".##...##.",
            "..#####..",
        ),
        32 to sprite(
            ".#######.",
            "##.....##",
            "#...#...#",
            "#..###..#",
            "#...#...#",
            "##.....##",
            ".#######.",
            "..#...#..",
        ),
        33 to sprite(
            ".#######.",
            "##.....##",
            "#.......#",
            "#..###..#",
            "#.......#",
            "##.....##",
            ".#######.",
            ".#.....#.",
        ),
        40 to mirrored(
            wardenTop + listOf(
                "##...####...###...##",
                "##....##....###...##",
                "###.........########",
            ),
        ),
        41 to mirrored(
            wardenTop + listOf(
                "##...####...#.#...##",
                "##....##....#.#...##",
                "###.........########",
            ),
        ),
        42 to mirrored(
            stationTop + listOf(
                "###..##..####..##..###",
                "#######..####..#######",
                "###..##..####..##..###",
            ),
        ),
        43 to mirrored(
            stationTop + listOf(
                "###..##..#..#..##..###",
                "#######..#..#..#######",
                "###..##..#..#..##..###",
            ),
        ),
        44 to mirrored(
            dreadnoughtTop + listOf(
                "###..#####..#####....###",
                "##...#####...####....###",
            ) + dreadnoughtCore,
        ),
        45 to mirrored(
            dreadnoughtTop + listOf(
                "###..#####..#####.##.###",
                "##...#####...####.##.###",
            ) + dreadnoughtCore,
        ),
        SHIELD_MODEL to sprite(
            "...########...",
            ".##........##.",
            "#.##.........#",
            "#..###.......#",
            "#..######....#",
            "#.###.######.#",
            "#..######....#",
            "#..###.......#",
            "#.##.........#",
            ".##........##.",
            "...########...",
        ),
        SHIELD_MODEL + 1 to sprite(
            "...#.#.#.#.#..",
            ".#..........#.",
            "..##.........#",
            "#..###........",
            "...######....#",
            "#.###.######..",
            "...######....#",
            "#..###........",
            "..##.........#",
            ".#..........#.",
            "..#.#.#.#.#...",
        ),
        BONUS_SHOT_MODEL to sprite(
            "##...",
            "#####",
            "##...",
        ),
        BONUS_SHOT_MODEL + 1 to sprite(
            "#.".repeat(ImpactGame.SCREEN_WIDTH / 2),
            "#".repeat(ImpactGame.SCREEN_WIDTH),
            ".#".repeat(ImpactGame.SCREEN_WIDTH / 2),
        ),
        BONUS_SHOT_MODEL + 2 to ImpactSprite(List(43) { "#" }),
        SHIP_MODEL to sprite(
            "##........",
            ".###......",
            ".######...",
            "###.######",
            ".######...",
            ".###......",
            "##........",
        ),
    )

    val playerShip: ImpactSprite = objects.getValue(SHIP_MODEL)

    val shot = sprite("###")

    val explosion1 = sprite(
        "#.#.#",
        ".###.",
        "##.##",
        ".###.",
        "#.#.#",
    )

    val explosion2 = sprite(
        "#...#",
        "..#..",
        ".#.#.",
        "..#..",
        "#...#",
    )

    val missileIcon = sprite(
        ".....",
        "##...",
        "#####",
        "##...",
        ".....",
    )

    val beamIcon = sprite(
        ".....",
        "#.#.#",
        "#####",
        "#.#.#",
        ".....",
    )

    val wallIcon = sprite(
        "..#..",
        "..#..",
        "..#..",
        "..#..",
        "..#..",
    )

    val heart = sprite(
        ".##.##.",
        "#######",
        "#######",
        ".#####.",
        "..###..",
        "...#...",
    )

    val introUnes = sprite(
        "..####....####...######....####...##########.....############",
        "..####....####...######....####...##########....############.",
        "..####....####...######....####..####...........####.........",
        "..####...####....#######..####...####..........####..........",
        "..####...####....#######..####...####..........####..........",
        ".####...####....####.###.####....##########...############...",
        ".####...####....####..#######....#########.....############..",
        ".####..####.....####..######....#####.................#####..",
        "####...####....####...######....#####.................#####..",
        "####...####....####....#####....#####.................####...",
        "###########...####....#####.....###########...############...",
        "##########....####.....####.....###########...###########....",
    )

    val introImpact: ImpactSprite = slanted(
        beside(
            gap = 2,
            listOf(
                "###########",
                "###########",
                "###########",
                "....###....",
                "....###....",
                "....###....",
                "....###....",
                "....###....",
                "....###....",
                "###########",
                "###########",
                "###########",
            ),
            listOf(
                "###.....###",
                "####...####",
                "#####.#####",
                "###########",
                "###.###.###",
                "###.###.###",
                "###..#..###",
                "###.....###",
                "###.....###",
                "###.....###",
                "###.....###",
                "###.....###",
            ),
            listOf(
                "#########..",
                "##########.",
                "###########",
                "###.....###",
                "###.....###",
                "###########",
                "##########.",
                "#########..",
                "###........",
                "###........",
                "###........",
                "###........",
            ),
            listOf(
                "...#####...",
                "..#######..",
                ".#########.",
                "####...####",
                "###.....###",
                "###.....###",
                "###########",
                "###########",
                "###########",
                "###.....###",
                "###.....###",
                "###.....###",
            ),
            listOf(
                "..#########",
                ".##########",
                "###########",
                "####.......",
                "###........",
                "###........",
                "###........",
                "###........",
                "####.......",
                "###########",
                ".##########",
                "..#########",
            ),
            listOf(
                "###########",
                "###########",
                "###########",
                "....###....",
                "....###....",
                "....###....",
                "....###....",
                "....###....",
                "....###....",
                "....###....",
                "....###....",
                "....###....",
            ),
        ),
    )

    val introShips: ImpactSprite = ImpactSprite(
        beside(
            gap = 7,
            rowsOf(SHIP_MODEL),
            rowsOf(20),
            rowsOf(22),
        ),
    )

    val enemies: Map<Int, ImpactEnemyType> = mapOf(
        DRONE to ImpactEnemyType(model = 20, lives = 1),
        WAVER to ImpactEnemyType(
            model = 22,
            lives = 1,
            movesUp = true,
            movesDown = true,
            topBound = 10,
            bottomBound = 30,
        ),
        GUNNER to ImpactEnemyType(model = 24, lives = 2, shotTime = 30),
        MINE to ImpactEnemyType(model = 26, lives = 3),
        DART to ImpactEnemyType(
            model = 28,
            lives = 1,
            movesUp = true,
            movesDown = true,
            movesOffScreen = true,
            topBound = 10,
            bottomBound = 32,
        ),
        TURRET to ImpactEnemyType(
            model = 30,
            lives = 6,
            floats = true,
            shotTime = 24,
            movesUp = true,
            movesDown = true,
            topBound = 10,
            bottomBound = 30,
        ),
        CARRIER to ImpactEnemyType(model = 32, lives = ImpactEnemyType.CARRIER_LIVES),
        WARDEN to boss(model = 40, lives = 30, shotTime = 16, bottomBound = 28),
        STATION to boss(model = 42, lives = 40, shotTime = 14, bottomBound = 24),
        WARDEN_PRIME to boss(model = 40, lives = 45, shotTime = 12, bottomBound = 28),
        DREADNOUGHT to boss(model = 44, lives = 55, shotTime = 12, bottomBound = 22),
        STATION_PRIME to boss(model = 42, lives = 65, shotTime = 10, bottomBound = 24),
        DREADNOUGHT_PRIME to boss(model = 44, lives = 80, shotTime = 8, bottomBound = 22),
    )

    val levels: List<ImpactLevel> = listOf(
        ImpactLevel(
            inverted = true,
            spawns = line(x = 100, y = 12, enemy = DRONE, count = 4) +
                line(x = 190, y = 30, enemy = DRONE, count = 4) +
                line(x = 290, y = 14, enemy = WAVER, count = 3, gap = 18, direction = 1) +
                ImpactSpawn(x = 370, y = 22, enemy = CARRIER) +
                stairs(x = 420, y = 10, enemy = DRONE, count = 4, rise = 8) +
                ImpactSpawn(x = 540, y = 14, enemy = GUNNER) +
                ImpactSpawn(x = 580, y = 30, enemy = GUNNER) +
                line(x = 640, y = 22, enemy = DRONE, count = 5, gap = 12) +
                ImpactSpawn(x = 780, y = 15, enemy = WARDEN, direction = 1),
        ),
        ImpactLevel(
            scenery = ImpactScenery(models = listOf(0, 1), soft = true),
            spawns = line(x = 100, y = 20, enemy = WAVER, count = 4, gap = 16, direction = -1) +
                line(x = 200, y = 12, enemy = DART, count = 3, gap = 20, direction = 1) +
                ImpactSpawn(x = 290, y = 26, enemy = GUNNER) +
                stairs(x = 330, y = 30, enemy = DRONE, count = 5, rise = -5) +
                ImpactSpawn(x = 440, y = 18, enemy = CARRIER) +
                line(x = 480, y = 28, enemy = WAVER, count = 4, gap = 16, direction = 1) +
                ImpactSpawn(x = 580, y = 12, enemy = MINE) +
                ImpactSpawn(x = 600, y = 24, enemy = MINE) +
                line(x = 660, y = 16, enemy = DART, count = 4, gap = 18, direction = -1) +
                ImpactSpawn(x = 820, y = 14, enemy = STATION, direction = 1),
        ),
        ImpactLevel(
            scenery = ImpactScenery(models = listOf(2, 3, 4)),
            spawns = line(x = 100, y = 12, enemy = GUNNER, count = 1) +
                line(x = 130, y = 24, enemy = DRONE, count = 4) +
                ImpactSpawn(x = 220, y = 20, enemy = TURRET, direction = 1) +
                line(x = 280, y = 10, enemy = MINE, count = 3, gap = 22) +
                ImpactSpawn(x = 370, y = 28, enemy = CARRIER) +
                line(x = 410, y = 18, enemy = WAVER, count = 5, gap = 14, direction = 1) +
                ImpactSpawn(x = 520, y = 12, enemy = GUNNER) +
                ImpactSpawn(x = 540, y = 26, enemy = GUNNER) +
                stairs(x = 600, y = 12, enemy = DART, count = 4, rise = 5, direction = 1) +
                ImpactSpawn(x = 720, y = 22, enemy = TURRET, direction = -1) +
                ImpactSpawn(x = 860, y = 12, enemy = WARDEN_PRIME, direction = 1),
        ),
        ImpactLevel(
            scenery = ImpactScenery(models = listOf(5, 6, 7)),
            spawns = line(x = 100, y = 14, enemy = DART, count = 4, gap = 16, direction = 1) +
                ImpactSpawn(x = 190, y = 12, enemy = TURRET, direction = 1) +
                ImpactSpawn(x = 215, y = 28, enemy = TURRET, direction = -1) +
                line(x = 290, y = 20, enemy = MINE, count = 4, gap = 18) +
                ImpactSpawn(x = 390, y = 16, enemy = CARRIER) +
                line(x = 430, y = 10, enemy = GUNNER, count = 3, gap = 26) +
                line(x = 443, y = 24, enemy = DRONE, count = 3, gap = 26) +
                line(x = 540, y = 22, enemy = WAVER, count = 6, gap = 12, direction = -1) +
                ImpactSpawn(x = 660, y = 12, enemy = CARRIER) +
                stairs(x = 700, y = 26, enemy = MINE, count = 3, rise = -7) +
                ImpactSpawn(x = 860, y = 12, enemy = DREADNOUGHT, direction = 1),
        ),
        ImpactLevel(
            inverted = true,
            scenery = ImpactScenery(models = listOf(8, 9, 10), upper = true),
            spawns = line(x = 100, y = 22, enemy = WAVER, count = 5, gap = 14, direction = 1) +
                ImpactSpawn(x = 200, y = 14, enemy = GUNNER) +
                ImpactSpawn(x = 215, y = 28, enemy = GUNNER) +
                line(x = 270, y = 18, enemy = DART, count = 5, gap = 15, direction = -1) +
                ImpactSpawn(x = 370, y = 24, enemy = CARRIER) +
                ImpactSpawn(x = 410, y = 14, enemy = TURRET, direction = 1) +
                line(x = 430, y = 30, enemy = MINE, count = 4, gap = 16) +
                ImpactSpawn(x = 520, y = 26, enemy = TURRET, direction = -1) +
                stairs(x = 580, y = 12, enemy = GUNNER, count = 4, rise = 6) +
                line(x = 700, y = 20, enemy = DRONE, count = 6, gap = 10) +
                ImpactSpawn(x = 880, y = 12, enemy = STATION_PRIME, direction = 1),
        ),
        ImpactLevel(
            inverted = true,
            scenery = ImpactScenery(models = listOf(8, 9, 10), upper = true),
            spawns = line(x = 100, y = 16, enemy = DART, count = 6, gap = 13, direction = 1) +
                line(x = 200, y = 12, enemy = MINE, count = 3, gap = 20) +
                line(x = 210, y = 28, enemy = MINE, count = 3, gap = 20) +
                ImpactSpawn(x = 300, y = 20, enemy = TURRET, direction = 1) +
                ImpactSpawn(x = 320, y = 12, enemy = TURRET, direction = 1) +
                ImpactSpawn(x = 380, y = 26, enemy = CARRIER) +
                line(x = 420, y = 14, enemy = GUNNER, count = 4, gap = 20) +
                line(x = 430, y = 28, enemy = WAVER, count = 4, gap = 20, direction = -1) +
                ImpactSpawn(x = 540, y = 18, enemy = CARRIER) +
                stairs(x = 580, y = 30, enemy = DART, count = 5, rise = -4, direction = -1) +
                ImpactSpawn(x = 690, y = 16, enemy = TURRET, direction = 1) +
                ImpactSpawn(x = 710, y = 28, enemy = TURRET, direction = -1) +
                line(x = 760, y = 22, enemy = DRONE, count = 6, gap = 10) +
                ImpactSpawn(x = 940, y = 10, enemy = DREADNOUGHT_PRIME, direction = 1),
        ),
    )

    private fun sprite(vararg rows: String) = ImpactSprite(rows.toList())

    private fun mirrored(top: List<String>) = ImpactSprite(top + top.reversed())

    private fun rowsOf(model: Int): List<String> {
        val sprite = objects.getValue(model)
        return List(sprite.height) { row ->
            String(CharArray(sprite.width) { column -> if (sprite.lit(column, row)) '#' else '.' })
        }
    }

    private fun beside(
        gap: Int,
        vararg glyphs: List<String>,
    ): List<String> {
        val height = glyphs.maxOf { it.size }
        return List(height) { row ->
            glyphs.joinToString(".".repeat(gap)) { glyph ->
                glyph.getOrNull(row) ?: ".".repeat(glyph.first().length)
            }
        }
    }

    private fun slanted(rows: List<String>): ImpactSprite {
        val lean = (rows.size - 1) / 4
        return ImpactSprite(
            rows.mapIndexed { index, row ->
                val shift = lean - index / 4
                ".".repeat(shift) + row + ".".repeat(lean - shift)
            },
        )
    }

    private fun boss(
        model: Int,
        lives: Int,
        shotTime: Int,
        bottomBound: Int,
    ) = ImpactEnemyType(
        model = model,
        lives = lives,
        floats = true,
        shotTime = shotTime,
        movesUp = true,
        movesDown = true,
        topBound = 8,
        bottomBound = bottomBound,
    )

    private fun line(
        x: Int,
        y: Int,
        enemy: Int,
        count: Int,
        gap: Int = 16,
        direction: Int = 0,
    ) = List(count) { ImpactSpawn(x + it * gap, y, enemy, direction) }

    private fun stairs(
        x: Int,
        y: Int,
        enemy: Int,
        count: Int,
        rise: Int,
        gap: Int = 16,
        direction: Int = 0,
    ) = List(count) { ImpactSpawn(x + it * gap, y + it * rise, enemy, direction) }
}
