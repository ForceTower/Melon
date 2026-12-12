package dev.forcetower.unes.wear.sync

import dev.forcetower.unes.wear.link.PhoneAccount

// The watch's own session, minted through the phone: a rotating refresh token can't be shared.
internal object WatchSessionHandoff {
    enum class Step { Keep, Clear, Request, ClearAndRequest }

    // `invalidated` is the dead-refresh latch: the stored pair can't be rotated any more.
    fun step(
        phone: PhoneAccount,
        storedUserId: String?,
        invalidated: Boolean,
    ): Step =
        when (phone) {
            PhoneAccount.SignedOut -> if (storedUserId == null) Step.Keep else Step.Clear
            PhoneAccount.Unknown -> if (storedUserId == null || invalidated) Step.Request else Step.Keep
            is PhoneAccount.SignedIn -> when {
                storedUserId == null -> Step.Request
                storedUserId != phone.userId -> Step.ClearAndRequest
                invalidated -> Step.Request
                else -> Step.Keep
            }
        }
}
