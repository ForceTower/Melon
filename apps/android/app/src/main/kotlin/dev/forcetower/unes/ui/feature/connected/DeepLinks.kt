package dev.forcetower.unes.ui.feature.connected

import dev.forcetower.unes.ui.feature.commute.CommuteFollowSeed
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.receiveAsFlow

// Carried by push notifications (the backend puts the URL in the FCM `data.url`
// key) and by plain VIEW intents. Nav3 has no URI routing of its own, so this
// parser is the whole mapping surface.
internal sealed interface DeepLinkTarget {
    data class Tab(
        val tab: ConnectedTab,
    ) : DeepLinkTarget
    data class Message(
        val id: String,
    ) : DeepLinkTarget
    data class MaterialsDiscipline(
        val disciplineId: String,
    ) : DeepLinkTarget
    data class MaterialDetail(
        val materialId: String,
    ) : DeepLinkTarget
    data object Reauth : DeepLinkTarget
    data object Calendar : DeepLinkTarget
    data object Assistants : DeepLinkTarget
    data class Connect(
        val code: String,
    ) : DeepLinkTarget

    // `ConnectedViewModel` fills in `bus` from the notification's last update;
    // without one the board opens alone.
    data class CommuteFollow(
        val bus: CommuteFollowSeed? = null,
    ) : DeepLinkTarget
}

// Hand-rolled instead of `android.net.Uri` so it stays a pure JVM function
// (plain-JUnit testable). Unknown or malformed URLs resolve to null and the
// link is dropped.
internal fun parseDeepLink(url: String): DeepLinkTarget? {
    parseConnectCode(url)?.let { return DeepLinkTarget.Connect(it) }
    val schemeEnd = url.indexOf("://")
    if (schemeEnd < 0 || !url.take(schemeEnd).equals("unes", ignoreCase = true)) return null
    val afterScheme = url.substring(schemeEnd + 3).substringBefore('#').substringBefore('?')
    val segments = afterScheme.split('/').filter { it.isNotEmpty() }

    val host = segments.firstOrNull()?.lowercase() ?: return null
    val rest = segments.drop(1)
    return when {
        host == "reauth" && rest.isEmpty() -> DeepLinkTarget.Reauth
        host == "calendar" && rest.isEmpty() -> DeepLinkTarget.Calendar
        host == "assistants" && rest.isEmpty() -> DeepLinkTarget.Assistants
        rest.isEmpty() -> tabFor(host)?.let(DeepLinkTarget::Tab)
        host == "messages" && rest.size == 1 -> DeepLinkTarget.Message(rest[0])
        host == "materials" && rest.size == 2 && rest[0].equals("discipline", ignoreCase = true) ->
            DeepLinkTarget.MaterialsDiscipline(rest[1])
        host == "materials" && rest.size == 1 -> DeepLinkTarget.MaterialDetail(rest[0])
        host == "commute" && rest == listOf("follow") -> DeepLinkTarget.CommuteFollow()
        else -> null
    }
}

// The QR on the sign-in page AI assistants open. It is `https` rather than
// `unes://` so a phone without the app lands on the website instead of nothing.
internal fun parseConnectCode(url: String): String? {
    val schemeEnd = url.indexOf("://")
    if (schemeEnd < 0 || !url.take(schemeEnd).equals("https", ignoreCase = true)) return null
    val segments = url
        .substring(schemeEnd + 3)
        .substringBefore('#')
        .substringBefore('?')
        .split('/')
        .filter { it.isNotEmpty() }
    if (segments.size != 4) return null
    val (host, scope, path, code) = segments
    val ours = host.equals(CONNECT_HOST, ignoreCase = true) &&
        scope.equals("oauth", ignoreCase = true) &&
        path.equals("connect", ignoreCase = true)
    return code.takeIf { ours && ConnectCode.matches(it) }
}

private const val CONNECT_HOST = "unes.forcetower.dev"
private val ConnectCode = Regex("[A-Za-z0-9_-]{16,128}")

private fun tabFor(host: String): ConnectedTab? =
    when (host) {
        "home" -> ConnectedTab.Overview
        "schedule" -> ConnectedTab.Schedule
        "classes" -> ConnectedTab.Classes
        "messages" -> ConnectedTab.Messages
        "me" -> ConnectedTab.Me
        else -> null
    }

// Rewrites the target tab's stack to the synthesized path a user would have
// walked organically, so back behaves as if they had. Reset-to-root on
// purpose: a notification tap should land in a predictable place even when
// the tab already had depth.
internal fun ConnectedNavigator.open(target: DeepLinkTarget) {
    when (target) {
        is DeepLinkTarget.Tab -> selectTab(target.tab)
        // Hoje watches the same persisted flag the banner does and opens the
        // sheet from there, so landing on the tab is the whole job here.
        DeepLinkTarget.Reauth -> selectTab(ConnectedTab.Overview)
        DeepLinkTarget.Calendar -> setStack(
            ConnectedTab.Me,
            listOf(ConnectedRoute.Me, ConnectedRoute.Calendar),
        )
        DeepLinkTarget.Assistants -> setStack(
            ConnectedTab.Me,
            listOf(ConnectedRoute.Me, ConnectedRoute.Assistants),
        )
        is DeepLinkTarget.Connect -> setStack(
            ConnectedTab.Me,
            listOf(ConnectedRoute.Me, ConnectedRoute.Assistants, ConnectedRoute.ConnectRequest(target.code)),
        )
        is DeepLinkTarget.Message -> setStack(
            ConnectedTab.Messages,
            listOf(ConnectedRoute.MessagesList, ConnectedRoute.MessageDetail(target.id)),
        )
        is DeepLinkTarget.MaterialsDiscipline -> setStack(
            ConnectedTab.Me,
            listOf(
                ConnectedRoute.Me,
                ConnectedRoute.Materials,
                ConnectedRoute.MaterialsDiscipline(target.disciplineId),
            ),
        )
        is DeepLinkTarget.MaterialDetail -> setStack(
            ConnectedTab.Me,
            listOf(
                ConnectedRoute.Me,
                ConnectedRoute.Materials,
                ConnectedRoute.MaterialsDetail(target.materialId),
            ),
        )
        is DeepLinkTarget.CommuteFollow -> setStack(
            ConnectedTab.Me,
            listOfNotNull(
                ConnectedRoute.Me,
                ConnectedRoute.Commute(target.bus?.direction?.wire),
                target.bus?.route(),
            ),
        )
    }
}

// Buffers the tap between `MelonActivity` (where the intent lands) and
// `ConnectedScreen` (where the navigator lives). Conflated on purpose: the
// shell may not exist yet — cold start, or the user is mid-onboarding — so
// the target waits here until the authenticated shell composes and collects,
// and a newer tap replaces a stale undelivered one.
@Singleton
internal class DeepLinkHandler @Inject constructor() {
    private val pending = Channel<DeepLinkTarget>(Channel.CONFLATED)

    val targets: Flow<DeepLinkTarget> = pending.receiveAsFlow()

    fun offer(url: String) {
        parseDeepLink(url)?.let { pending.trySend(it) }
    }
}
