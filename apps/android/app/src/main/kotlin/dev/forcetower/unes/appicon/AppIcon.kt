package dev.forcetower.unes.appicon

import dev.forcetower.melon.core.companion.CompanionUnlocks

internal enum class AppIcon(
    // The name iOS uses and the API stores in `unlockedAppIcons`.
    val wireName: String,
    val isSecret: Boolean,
    // The manifest alias carrying this icon's launcher entry.
    val launcherAlias: String,
) {
    Aurora(
        wireName = "Aurora",
        isSecret = false,
        launcherAlias = "dev.forcetower.unes.MainActivity",
    ),

    // Discovered by finding the hidden game on the watch.
    NowShip(
        wireName = CompanionUnlocks.NOW_SHIP_ICON,
        isSecret = true,
        launcherAlias = "dev.forcetower.unes.launcher.NowShip",
    ),
    ;

    companion object {
        val secrets: List<AppIcon> = entries.filter { it.isSecret }

        fun fromWireName(name: String): AppIcon? = entries.firstOrNull { it.wireName == name }
    }
}

internal fun AppIcon.isLocked(unlocked: Set<AppIcon>): Boolean = isSecret && this !in unlocked
