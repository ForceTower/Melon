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

internal class FinalStretchComplicationService : SuspendingComplicationDataSourceService() {
    override suspend fun onComplicationRequest(request: ComplicationRequest): ComplicationData {
        val glance = watchSurfaces.glanceReader().read()
        val daysLeft = glance.finalStretch?.takeIf { glance.signedIn }?.daysLeft ?: return NoDataComplicationData()
        val tapAction = WearLaunch.Today.pendingIntent(this)
        return finalStretchComplication(request.complicationType, daysLeft, tapAction) ?: NoDataComplicationData()
    }

    override fun getPreviewData(type: ComplicationType): ComplicationData? =
        finalStretchComplication(type, PREVIEW_DAYS_LEFT, tapAction = null)

    private companion object {
        const val PREVIEW_DAYS_LEFT = 23
    }
}

internal fun Context.finalStretchComplication(
    type: ComplicationType,
    daysLeft: Int,
    tapAction: PendingIntent?,
): ComplicationData? {
    if (type != ComplicationType.SHORT_TEXT) return null
    val days = resources.getQuantityString(R.plurals.final_stretch_days, daysLeft, daysLeft)
    return ShortTextComplicationData.Builder(
        plainText(getString(R.string.complication_final_stretch_text, daysLeft)),
        plainText(getString(R.string.complication_final_stretch_description, days)),
    )
        .setMonochromaticImage(monochromaticImage(R.drawable.ic_surface_bolt))
        .setTapAction(tapAction)
        .build()
}
