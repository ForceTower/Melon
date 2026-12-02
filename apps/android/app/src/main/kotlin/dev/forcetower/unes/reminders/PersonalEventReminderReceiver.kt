package dev.forcetower.unes.reminders

import android.Manifest
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.net.toUri
import dagger.hilt.android.AndroidEntryPoint
import dev.forcetower.unes.MainActivity
import dev.forcetower.unes.R
import javax.inject.Inject
import kotlinx.serialization.json.Json

// Fires the reminders the student set on their own calendar entries and
// re-arms the next alarm. Also the boot/clock-change hook: RTC alarms don't
// survive a reboot and are pinned to wall-clock time. It needs only the
// snapshot file and system services — no database.
@AndroidEntryPoint
internal class PersonalEventReminderReceiver : BroadcastReceiver() {

    @Inject lateinit var json: Json

    override fun onReceive(
        context: Context,
        intent: Intent,
    ) {
        when (intent.action) {
            ACTION_FIRE -> {
                postDueReminders(context)
                PersonalEventReminderAlarms.rearm(context, json)
            }
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED,
            -> PersonalEventReminderAlarms.rearm(context, json)
        }
    }

    private fun postDueReminders(context: Context) {
        val snapshot = PersonalEventReminderSnapshot.load(context, json) ?: return
        val due = PersonalEventReminderAlarms.dueEntries(snapshot, System.currentTimeMillis())
        if (due.isEmpty()) return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return
        }

        val manager = NotificationManagerCompat.from(context)
        manager.createNotificationChannel(
            NotificationChannelCompat.Builder(CHANNEL_ID, NotificationManagerCompat.IMPORTANCE_DEFAULT)
                .setName(context.getString(R.string.notif_personal_event_channel))
                .build(),
        )
        due.forEach { entry ->
            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_unes)
                .setColor(ContextCompat.getColor(context, R.color.notification_accent))
                .setContentTitle(context.getString(R.string.notif_personal_event_title))
                .setContentText(entry.title)
                .setContentIntent(contentIntent(context, entry.id))
                .setAutoCancel(true)
                .build()
            manager.notify(entry.id.hashCode(), notification)
        }
    }

    // Taps land on Calendário through the same unes:// path notification pushes
    // use — MainActivity reads either the data URI or the "url" extra.
    private fun contentIntent(
        context: Context,
        id: String,
    ): PendingIntent {
        val intent = Intent(context, MainActivity::class.java).apply {
            action = Intent.ACTION_VIEW
            data = CALENDAR_DEEPLINK.toUri()
            putExtra("url", CALENDAR_DEEPLINK)
        }
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        return PendingIntent.getActivity(context, id.hashCode(), intent, flags)
    }

    companion object {
        const val ACTION_FIRE = "dev.forcetower.unes.reminders.ACTION_FIRE_PERSONAL"
        private const val CHANNEL_ID = "personal_event_reminders"
        private const val CALENDAR_DEEPLINK = "unes://calendar"
    }
}
