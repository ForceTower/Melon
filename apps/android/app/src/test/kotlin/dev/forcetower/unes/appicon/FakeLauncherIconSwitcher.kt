package dev.forcetower.unes.appicon

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow

internal class FakeLauncherIconSwitcher(
    initial: AppIcon = AppIcon.Aurora,
) : LauncherIconSwitcher {
    var accepts = true
    val requests = mutableListOf<AppIcon>()

    override val current: Flow<AppIcon>
        field = MutableStateFlow(initial)

    override suspend fun switchTo(icon: AppIcon): Boolean {
        requests += icon
        if (accepts) current.value = icon
        return accepts
    }
}
