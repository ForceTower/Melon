package dev.forcetower.melon.core.companion

object CompanionLink {
    // Declared by the phone app in `res/values/wear.xml`, so the watch can tell it from other nodes.
    const val PHONE_CAPABILITY = "melon_phone"

    // Declared by the watch app the same way, so the phone can tell whether a watch has it installed.
    const val WATCH_CAPABILITY = "melon_watch"

    // Data item the phone keeps current; it syncs to the watch whenever the two connect.
    const val ACCOUNT_PATH = "/melon/account"

    // Data items under this prefix change when the watch should fetch: a `CompanionMirrorRevision`
    // as the phone's mirror moves, a `CompanionPushNudge` as a push arrives.
    const val NUDGE_PATH_PREFIX = "/melon/nudge"
    const val MIRROR_NUDGE_PATH = "$NUDGE_PATH_PREFIX/mirror"
    const val PUSH_NUDGE_PATH = "$NUDGE_PATH_PREFIX/push"

    // Data item the watch keeps: a `CompanionUnlocks` with the secret app icons it has discovered.
    const val UNLOCKS_PATH = "/melon/unlocks"

    // Request the watch sends to the phone, which answers with a `CompanionSessionReply`.
    const val SESSION_PATH = "/melon/companion-session"
}
