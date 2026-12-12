package dev.forcetower.unes.wear.ongoing

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.wear.ongoing.OngoingActivity
import androidx.wear.ongoing.Status
import dagger.hilt.android.qualifiers.ApplicationContext
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.surfaces.WatchGlance
import dev.forcetower.unes.wear.surfaces.pendingIntent
import dev.forcetower.unes.wear.surfaces.scheduleLine
import dev.forcetower.unes.wear.ui.feature.today.TodayHero
import dev.forcetower.unes.wear.ui.feature.today.toHero
import dev.forcetower.unes.wear.ui.navigation.WearLaunch
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
internal class OngoingClassNotifier @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val notifications = NotificationManagerCompat.from(context)

    fun update(glance: WatchGlance) {
        val running = runningClass(glance)
        if (running == null) {
            notifications.cancel(NOTIFICATION_ID)
            return
        }
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        createChannel()
        val status = running.scheduleLine(context)
        val touchIntent = WearLaunch.Today.pendingIntent(context)
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_unes_mark)
            .setContentTitle(running.title)
            .setContentText(status)
            .setContentIntent(touchIntent)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
        OngoingActivity.Builder(context, NOTIFICATION_ID, notification)
            .setStaticIcon(R.drawable.ic_surface_school)
            .setTouchIntent(touchIntent)
            .setTitle(running.title)
            // A text part rather than a template, where a "#" in a room name would start a placeholder.
            .setStatus(Status.forPart(Status.TextPart(status)))
            .build()
            .apply(context)
        notifications.notify(NOTIFICATION_ID, notification.build())
    }

    private fun createChannel() {
        notifications.createNotificationChannel(
            NotificationChannelCompat.Builder(CHANNEL_ID, NotificationManagerCompat.IMPORTANCE_LOW)
                .setName(context.getString(R.string.ongoing_class_channel))
                .setSound(null, null)
                .setVibrationEnabled(false)
                .setShowBadge(false)
                .build(),
        )
    }

    private companion object {
        const val CHANNEL_ID = "ongoing_class"
        const val NOTIFICATION_ID = 1001
    }
}

internal fun runningClass(glance: WatchGlance): TodayHero? =
    glance.nowClass?.takeIf { glance.signedIn && it.isHappeningNow }?.toHero()
