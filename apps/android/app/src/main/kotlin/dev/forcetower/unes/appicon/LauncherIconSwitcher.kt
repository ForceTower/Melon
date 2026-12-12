package dev.forcetower.unes.appicon

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import co.touchlab.kermit.Logger
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.withContext

internal interface LauncherIconSwitcher {
    val current: Flow<AppIcon>

    // False when the system refused the change.
    suspend fun switchTo(icon: AppIcon): Boolean
}

@Singleton
internal class PackageManagerLauncherIconSwitcher @Inject constructor(
    @ApplicationContext private val context: Context,
    logger: Logger,
) : LauncherIconSwitcher {
    private val log = logger.withTag("LauncherIconSwitcher")
    private val selected = MutableStateFlow<AppIcon?>(null)

    override val current: Flow<AppIcon> = flow {
        if (selected.value == null) selected.compareAndSet(null, enabledIcon())
        emitAll(selected.filterNotNull())
    }

    override suspend fun switchTo(icon: AppIcon): Boolean =
        withContext(Dispatchers.IO) {
            try {
                // Enabled before the others are disabled, so the launcher always has an entry.
                icon.setEnabled(true)
                AppIcon.entries.filter { it != icon }.forEach { it.setEnabled(false) }
                selected.value = icon
                log.i { "launcher icon set icon=${icon.wireName}" }
                true
            } catch (e: SecurityException) {
                log.w(e) { "launcher icon change refused icon=${icon.wireName}" }
                false
            } catch (e: IllegalArgumentException) {
                log.w(e) { "launcher icon change failed icon=${icon.wireName}" }
                false
            }
        }

    private suspend fun enabledIcon(): AppIcon =
        withContext(Dispatchers.IO) {
            AppIcon.entries.firstOrNull { it != AppIcon.Aurora && it.isEnabled() } ?: AppIcon.Aurora
        }

    private fun AppIcon.isEnabled(): Boolean =
        context.packageManager.getComponentEnabledSetting(component()) ==
            PackageManager.COMPONENT_ENABLED_STATE_ENABLED

    private fun AppIcon.setEnabled(enabled: Boolean) {
        val state = if (enabled) {
            PackageManager.COMPONENT_ENABLED_STATE_ENABLED
        } else {
            PackageManager.COMPONENT_ENABLED_STATE_DISABLED
        }
        context.packageManager.setComponentEnabledSetting(component(), state, PackageManager.DONT_KILL_APP)
    }

    private fun AppIcon.component() = ComponentName(context.packageName, launcherAlias)
}
