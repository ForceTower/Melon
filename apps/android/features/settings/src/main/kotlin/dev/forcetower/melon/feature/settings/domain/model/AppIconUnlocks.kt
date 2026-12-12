package dev.forcetower.melon.feature.settings.domain.model

// Icon names as the API stores them, including ones this build has no icon for.
data class AppIconUnlocks(
    val unlocked: Set<String> = emptySet(),
    // Unlocked on this device and not yet shown to the user.
    val unannounced: Set<String> = emptySet(),
    // Unlocked here and missing from what the server last reported.
    val unsynced: Set<String> = emptySet(),
)
