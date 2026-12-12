package dev.forcetower.unes.appicon

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow

internal class FakeLauncherIconSwitcher(
    initial: AppIcon = AppIcon.Aurora,
) : LauncherIconSwitcher {
    private val selected = MutableStateFlow(initial)
    var accepts = true
    val requests = mutableListOf<AppIcon>()

    override val current: Flow<AppIcon> = selected

    override suspend fun switchTo(icon: AppIcon): Boolean {
        requests += icon
        if (accepts) selected.value = icon
        return accepts
    }
}
