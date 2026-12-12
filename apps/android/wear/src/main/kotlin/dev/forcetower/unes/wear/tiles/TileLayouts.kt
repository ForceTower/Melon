package dev.forcetower.unes.wear.tiles

import android.content.Context
import androidx.wear.protolayout.ActionBuilders.AndroidActivity
import androidx.wear.protolayout.ActionBuilders.LaunchAction
import androidx.wear.protolayout.ActionBuilders.stringExtra
import androidx.wear.protolayout.DimensionBuilders.expand
import androidx.wear.protolayout.LayoutElementBuilders.LayoutElement
import androidx.wear.protolayout.ModifiersBuilders.Clickable
import androidx.wear.protolayout.ModifiersBuilders.Padding
import androidx.wear.protolayout.material3.MaterialScope
import androidx.wear.protolayout.material3.Typography
import androidx.wear.protolayout.material3.card
import androidx.wear.protolayout.material3.primaryLayout
import androidx.wear.protolayout.material3.text
import androidx.wear.protolayout.material3.textEdgeButton
import androidx.wear.protolayout.modifiers.LayoutModifier
import androidx.wear.protolayout.modifiers.background
import androidx.wear.protolayout.modifiers.clickable
import androidx.wear.protolayout.modifiers.contentDescription
import androidx.wear.protolayout.modifiers.padding
import androidx.wear.protolayout.types.layoutString
import dev.forcetower.unes.wear.MainActivity
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.ui.navigation.WearLaunch

internal fun WearLaunch.toClickable(context: Context): Clickable {
    val activity = AndroidActivity.Builder()
        .setPackageName(context.packageName)
        .setClassName(MainActivity::class.java.name)
        .addKeyToExtraMapping(WearLaunch.EXTRA_DESTINATION, stringExtra(destination))
    argument?.let { activity.addKeyToExtraMapping(WearLaunch.EXTRA_ARGUMENT, stringExtra(it)) }
    return clickable(
        action = LaunchAction.Builder().setAndroidActivity(activity.build()).build(),
        id = destination,
    )
}

internal fun MaterialScope.surfaceTile(
    title: String,
    action: String,
    onAction: WearLaunch,
    card: MaterialScope.() -> LayoutElement,
): LayoutElement =
    primaryLayout(
        mainSlot = card,
        titleSlot = { text(title.layoutString, color = colorScheme.onSurfaceVariant) },
        bottomSlot = {
            textEdgeButton(
                onClick = onAction.toClickable(context),
                labelContent = { text(action.layoutString) },
            )
        },
    )

internal fun MaterialScope.surfaceCard(
    onClick: WearLaunch,
    description: String,
    contentPadding: Padding = padding(CARD_PADDING),
    content: MaterialScope.() -> LayoutElement,
): LayoutElement =
    card(
        onClick = onClick.toClickable(context),
        modifier = LayoutModifier.background(colorScheme.surfaceContainer).contentDescription(description),
        width = expand(),
        height = expand(),
        contentPadding = contentPadding,
        content = content,
    )

// A card that only has something to say: no classes, no messages, not signed in.
internal fun MaterialScope.noticeCard(
    onClick: WearLaunch,
    notice: String,
): LayoutElement =
    surfaceCard(onClick, description = notice) {
        text(
            notice.layoutString,
            typography = Typography.BODY_MEDIUM,
            color = colorScheme.onSurfaceVariant,
            maxLines = 2,
        )
    }

internal fun MaterialScope.signedOutTile(title: String): LayoutElement =
    surfaceTile(
        title = title,
        action = context.getString(R.string.surface_open_app),
        onAction = WearLaunch.Today,
    ) {
        noticeCard(WearLaunch.Today, context.getString(R.string.signed_out_title))
    }

private const val CARD_PADDING = 8f
