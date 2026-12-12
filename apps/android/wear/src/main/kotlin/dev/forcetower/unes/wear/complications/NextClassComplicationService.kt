package dev.forcetower.unes.wear.complications

import android.app.PendingIntent
import android.content.Context
import androidx.wear.watchface.complications.data.ComplicationData
import androidx.wear.watchface.complications.data.ComplicationType
import androidx.wear.watchface.complications.data.LongTextComplicationData
import androidx.wear.watchface.complications.data.NoDataComplicationData
import androidx.wear.watchface.complications.data.RangedValueComplicationData
import androidx.wear.watchface.complications.data.ShortTextComplicationData
import androidx.wear.watchface.complications.datasource.ComplicationRequest
import androidx.wear.watchface.complications.datasource.SuspendingComplicationDataSourceService
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.surfaces.countdown
import dev.forcetower.unes.wear.surfaces.label
import dev.forcetower.unes.wear.surfaces.pendingIntent
import dev.forcetower.unes.wear.surfaces.scheduleLine
import dev.forcetower.unes.wear.surfaces.unitLabel
import dev.forcetower.unes.wear.surfaces.watchSurfaces
import dev.forcetower.unes.wear.ui.feature.today.TodayHero
import dev.forcetower.unes.wear.ui.feature.today.toHero
import dev.forcetower.unes.wear.ui.navigation.WearLaunch

internal class NextClassComplicationService : SuspendingComplicationDataSourceService() {
    override suspend fun onComplicationRequest(request: ComplicationRequest): ComplicationData {
        val glance = watchSurfaces.glanceReader().read()
        val hero = glance.nowClass?.takeIf { glance.signedIn }?.toHero() ?: return NoDataComplicationData()
        val tapAction = WearLaunch.Today.pendingIntent(this)
        return nextClassComplication(request.complicationType, hero, tapAction) ?: NoDataComplicationData()
    }

    override fun getPreviewData(type: ComplicationType): ComplicationData? =
        nextClassComplication(
            type,
            TodayHero(
                offerId = "",
                title = getString(R.string.complication_preview_class_title),
                startTime = getString(R.string.complication_preview_class_start),
                endTime = null,
                room = getString(R.string.complication_preview_class_room),
                happeningNow = false,
                minutes = PREVIEW_MINUTES,
                progress = PREVIEW_PROGRESS,
            ),
            tapAction = null,
        )

    private companion object {
        const val PREVIEW_MINUTES = 38
        const val PREVIEW_PROGRESS = 0.68f
    }
}

internal fun Context.nextClassComplication(
    type: ComplicationType,
    hero: TodayHero,
    tapAction: PendingIntent?,
): ComplicationData? {
    val schedule = hero.scheduleLine(this)
    val countdown = hero.countdown()
    val clock = monochromaticImage(R.drawable.ic_surface_schedule)
    val description = plainText(
        getString(
            if (hero.happeningNow) {
                R.string.complication_running_class_description
            } else {
                R.string.complication_next_class_description
            },
            hero.title,
            schedule,
        ),
    )
    return when (type) {
        // Renderers draw the text above the title, which puts the class over its time and room.
        ComplicationType.LONG_TEXT ->
            LongTextComplicationData.Builder(plainText(hero.title), description)
                .setTitle(plainText(schedule))
                .setMonochromaticImage(clock)
                .setTapAction(tapAction)
                .build()
        ComplicationType.RANGED_VALUE ->
            RangedValueComplicationData.Builder(value = hero.progress, min = 0f, max = 1f, description)
                .apply {
                    if (countdown == null) {
                        setMonochromaticImage(clock)
                    } else {
                        setText(plainText(countdown.amount.toString()))
                        setTitle(plainText(countdown.unitLabel(this@nextClassComplication)))
                    }
                }
                .setTapAction(tapAction)
                .build()
        ComplicationType.SHORT_TEXT ->
            ShortTextComplicationData.Builder(plainText(countdown?.label(this) ?: hero.startTime), description)
                .setMonochromaticImage(clock)
                .setTapAction(tapAction)
                .build()
        else -> null
    }
}
