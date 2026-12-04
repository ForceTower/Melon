package dev.forcetower.melon.core.analytics

// Deliberately small (GA4-style): most product questions are answered by "what
// screen did they see" and "what did they tap". Add a method only when
// something genuinely isn't a screen view or a content selection.
interface Analytics {
    // "screen_view"; `name` should come from [Screens].
    fun screen(
        name: String,
        properties: Map<String, Any> = emptyMap(),
    )

    // "select_content"; `contentType` should come from [ContentTypes].
    fun selectContent(
        contentType: String,
        itemId: String? = null,
        properties: Map<String, Any> = emptyMap(),
    )

    // These do NOT survive [reset], so re-apply device context after a logout.
    fun register(properties: Map<String, Any>)

    // Call on login. Without it, analytics counts devices, not users, and can't
    // stitch a person's phone + watch together.
    fun identify(
        userId: String,
        properties: Map<String, Any> = emptyMap(),
    )

    // Call on logout.
    fun reset()
}

object NoOpAnalytics : Analytics {
    override fun screen(
        name: String,
        properties: Map<String, Any>,
    ) = Unit
    override fun selectContent(
        contentType: String,
        itemId: String?,
        properties: Map<String, Any>,
    ) = Unit
    override fun register(properties: Map<String, Any>) = Unit
    override fun identify(
        userId: String,
        properties: Map<String, Any>,
    ) = Unit
    override fun reset() = Unit
}
