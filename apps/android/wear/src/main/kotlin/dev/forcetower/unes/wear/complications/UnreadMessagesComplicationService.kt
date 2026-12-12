package dev.forcetower.unes.wear.complications

import android.app.PendingIntent
import android.content.Context
import androidx.wear.watchface.complications.data.ComplicationData
import androidx.wear.watchface.complications.data.ComplicationType
import androidx.wear.watchface.complications.data.NoDataComplicationData
import androidx.wear.watchface.complications.data.ShortTextComplicationData
import androidx.wear.watchface.complications.datasource.ComplicationRequest
import androidx.wear.watchface.complications.datasource.SuspendingComplicationDataSourceService
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.surfaces.pendingIntent
import dev.forcetower.unes.wear.surfaces.watchSurfaces
import dev.forcetower.unes.wear.ui.navigation.WearLaunch

internal class UnreadMessagesComplicationService : SuspendingComplicationDataSourceService() {
    override suspend fun onComplicationRequest(request: ComplicationRequest): ComplicationData {
        val glance = watchSurfaces.glanceReader().read()
        if (!glance.signedIn) return NoDataComplicationData()
        val tapAction = WearLaunch.Messages.pendingIntent(this)
        return unreadMessagesComplication(request.complicationType, glance.unreadCount, tapAction)
            ?: NoDataComplicationData()
    }

    override fun getPreviewData(type: ComplicationType): ComplicationData? =
        unreadMessagesComplication(type, PREVIEW_UNREAD, tapAction = null)

    private companion object {
        const val PREVIEW_UNREAD = 2
    }
}

internal fun Context.unreadMessagesComplication(
    type: ComplicationType,
    unreadCount: Int,
    tapAction: PendingIntent?,
): ComplicationData? {
    if (type != ComplicationType.SHORT_TEXT) return null
    val unread = if (unreadCount == 0) {
        getString(R.string.messages_all_read)
    } else {
        resources.getQuantityString(R.plurals.messages_unread, unreadCount, unreadCount)
    }
    return ShortTextComplicationData.Builder(
        plainText(unreadCount.toString()),
        plainText(getString(R.string.complication_unread_description, unread)),
    )
        .setMonochromaticImage(monochromaticImage(R.drawable.ic_surface_chat))
        .setTapAction(tapAction)
        .build()
}
