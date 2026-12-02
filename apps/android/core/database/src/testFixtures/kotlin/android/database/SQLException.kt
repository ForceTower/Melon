package android.database

// Shadows the mockable android.jar stub, whose constructors drop the message that
// Room's @Upsert reads to fall back from a UNIQUE violation to an update.
open class SQLException : RuntimeException {
    constructor() : super()
    constructor(message: String?) : super(message)
    constructor(message: String?, cause: Throwable?) : super(message, cause)
}
