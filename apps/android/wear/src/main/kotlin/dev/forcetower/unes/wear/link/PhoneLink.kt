package dev.forcetower.unes.wear.link

import dev.forcetower.melon.core.companion.CompanionSession
import dev.forcetower.melon.core.companion.CompanionUnlocks

internal sealed interface PhoneAccount {
    // Until the phone app has run once with a watch paired.
    data object Unknown : PhoneAccount

    data object SignedOut : PhoneAccount

    data class SignedIn(
        val userId: String,
    ) : PhoneAccount
}

internal sealed interface SessionReply {
    // No phone in reach: the request never left the watch.
    data object Unreachable : SessionReply

    // The phone answered without a session: it is signed out, or the mint failed.
    data object Refused : SessionReply

    data class Minted(
        val session: CompanionSession,
    ) : SessionReply
}

internal interface PhoneLink {
    suspend fun account(): PhoneAccount

    suspend fun requestSession(machineId: String): SessionReply

    suspend fun openOnPhone(deeplink: String): Boolean

    // Opens UNES on the phone, or its Play Store page when the phone doesn't have it.
    suspend fun openAppOnPhone(): Boolean

    // Kept as a data item, so it reaches a phone that is out of reach right now.
    suspend fun publishUnlocks(unlocks: CompanionUnlocks): Boolean
}
