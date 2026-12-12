package dev.forcetower.unes.wear.surfaces

import android.content.ComponentName
import android.content.Context
import androidx.wear.tiles.TileService
import androidx.wear.watchface.complications.datasource.ComplicationDataSourceUpdateRequester
import dagger.hilt.EntryPoint
import dagger.hilt.InstallIn
import dagger.hilt.android.EntryPointAccessors
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import dev.forcetower.unes.wear.complications.FinalStretchComplicationService
import dev.forcetower.unes.wear.complications.NextClassComplicationService
import dev.forcetower.unes.wear.complications.UnreadMessagesComplicationService
import dev.forcetower.unes.wear.di.ApplicationScope
import dev.forcetower.unes.wear.ongoing.ClassBoundaryAlarm
import dev.forcetower.unes.wear.ongoing.OngoingClassNotifier
import dev.forcetower.unes.wear.tiles.DayTileService
import dev.forcetower.unes.wear.tiles.MessagesTileService
import dev.forcetower.unes.wear.tiles.NextClassTileService
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.time.Instant
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.distinctUntilChangedBy
import kotlinx.coroutines.launch

@Singleton
internal class WatchSurfaces @Inject constructor(
    @ApplicationContext private val context: Context,
    @ApplicationScope private val scope: CoroutineScope,
    private val glanceReader: WatchGlanceReader,
    private val ongoingClass: OngoingClassNotifier,
    private val classBoundaryAlarm: ClassBoundaryAlarm,
) {
    fun start() {
        scope.launch {
            glanceReader.observe().distinctUntilChangedBy { it.atRest() }.collect { publish(it) }
        }
    }

    // For a broadcast, which may have started the process and only keeps it alive until this returns.
    suspend fun refresh() = publish(glanceReader.read())

    private fun publish(glance: WatchGlance) {
        val tiles = TileService.getUpdater(context)
        TILES.forEach(tiles::requestUpdate)
        COMPLICATIONS.forEach {
            ComplicationDataSourceUpdateRequester.create(context, ComponentName(context, it)).requestUpdateAll()
        }
        ongoingClass.update(glance)
        classBoundaryAlarm.arm(glance)
    }

    private companion object {
        val TILES = listOf(
            NextClassTileService::class.java,
            DayTileService::class.java,
            MessagesTileService::class.java,
        )
        val COMPLICATIONS = listOf(
            NextClassComplicationService::class.java,
            FinalStretchComplicationService::class.java,
            UnreadMessagesComplicationService::class.java,
        )
    }
}

// A countdown ticking on is not a change the surfaces are pushed for.
internal fun WatchGlance.atRest(): WatchGlance =
    copy(now = Instant.DISTANT_PAST, nowClass = nowClass?.copy(startsInMinutes = 0))

// The system creates tile and complication services itself, so they can't take constructor injection.
@EntryPoint
@InstallIn(SingletonComponent::class)
internal interface WatchSurfacesEntryPoint {
    fun glanceReader(): WatchGlanceReader

    fun surfaces(): WatchSurfaces

    @ApplicationScope
    fun applicationScope(): CoroutineScope
}

internal val Context.watchSurfaces: WatchSurfacesEntryPoint
    get() = EntryPointAccessors.fromApplication(applicationContext, WatchSurfacesEntryPoint::class.java)
