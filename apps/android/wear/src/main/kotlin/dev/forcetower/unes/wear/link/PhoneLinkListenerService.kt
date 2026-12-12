package dev.forcetower.unes.wear.link

import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.WearableListenerService
import dagger.hilt.android.AndroidEntryPoint
import dev.forcetower.melon.core.companion.CompanionLink
import dev.forcetower.unes.wear.sync.MirrorRefreshScheduler
import dev.forcetower.unes.wear.sync.WatchSync
import javax.inject.Inject

@AndroidEntryPoint
internal class PhoneLinkListenerService : WearableListenerService() {
    @Inject
    lateinit var watchSync: WatchSync

    @Inject
    lateinit var refreshScheduler: MirrorRefreshScheduler

    override fun onDataChanged(events: DataEventBuffer) {
        val paths = events.mapNotNull { it.dataItem.uri.path }
        when {
            // An account change settles the session first and fetches by itself.
            CompanionLink.ACCOUNT_PATH in paths -> watchSync.onPhoneAccountChanged()
            paths.any { it.startsWith(CompanionLink.NUDGE_PATH_PREFIX) } -> refreshScheduler.refreshNow()
        }
    }
}
