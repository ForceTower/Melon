package dev.forcetower.unes.widgets.views

import android.graphics.Typeface
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.text.style.StyleSpan
import android.widget.RemoteViews
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceModifier
import androidx.glance.LocalContext
import androidx.glance.appwidget.AndroidRemoteViews
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.unit.ColorProvider
import dev.forcetower.unes.R
import dev.forcetower.unes.designsystem.theme.MelonWidgetBrand
import dev.forcetower.unes.designsystem.theme.MelonWidgetTheme
import dev.forcetower.unes.widgets.NextClassEntry

// Body and footer live in nested Columns to stay under Glance's 10-child
// container ceiling; `TomorrowLine` returns a single Column for the same
// reason — its multi-line accent emits would otherwise count as separate
// children of the parent.
@Composable
internal fun DayDoneMediumContent(
    entry: NextClassEntry,
    theme: MelonWidgetTheme,
) {
    val context = LocalContext.current
    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .padding(16.dp),
    ) {
        Text(
            text = context.getString(R.string.widget_day_done_eyebrow),
            style = WidgetText.mono(9.5f, FontWeight.Normal, theme.ink3),
            maxLines = 1,
        )

        Column(modifier = GlanceModifier.padding(top = 14.dp)) {
            TomorrowLine(line = entry.dayDoneLine, theme = theme)
            if (entry.title.isNotBlank()) {
                Text(
                    modifier = GlanceModifier.padding(top = 4.dp),
                    text = entry.title,
                    style = WidgetText.sans(12f, theme.ink3),
                    maxLines = 1,
                )
            }
            if (entry.room.isNotBlank()) {
                Text(
                    modifier = GlanceModifier.padding(top = 2.dp),
                    text = entry.room,
                    style = WidgetText.sans(11f, theme.ink4),
                    maxLines = 1,
                )
            }
        }

        Spacer(modifier = GlanceModifier.defaultWeight())

        Column {
            HairlineDivider(theme)
            Row(
                modifier = GlanceModifier.fillMaxWidth().padding(top = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = context.resources.getQuantityString(
                        R.plurals.widget_day_done_completed_count,
                        entry.completedTodayCount,
                        entry.completedTodayCount,
                    ),
                    style = WidgetText.sans(11f, theme.ink3),
                    maxLines = 1,
                )
                Spacer(modifier = GlanceModifier.defaultWeight())
                CompletedDots(count = entry.completedTodayCount)
            }
        }
    }
}

// Glance's `Text` accepts only a `String`, which forces split-line rendering
// when you want two styles in one phrase. Routing through `RemoteViews` +
// `SpannableString` via Glance's `AndroidRemoteViews` escape hatch produces
// a single inline-styled run that wraps naturally.
@Composable
private fun TomorrowLine(
    line: String?,
    theme: MelonWidgetTheme,
) {
    val head: String? = line?.let {
        val sep = it.indexOf(" · ")
        if (sep < 0) null else it.substring(0, sep)
    }
    val context = LocalContext.current

    if (head == null) {
        Text(
            text = context.getString(R.string.overview_today_empty),
            style = WidgetText.serif(26f, theme.ink),
            maxLines = 2,
        )
        return
    }

    val prefix = "Sem aulas até "
    val spannable = SpannableStringBuilder().apply {
        append(prefix)
        val start = length
        append(head)
        setSpan(
            ForegroundColorSpan(MelonWidgetBrand.coral.toArgb()),
            start,
            length,
            Spanned.SPAN_EXCLUSIVE_EXCLUSIVE,
        )
        setSpan(
            StyleSpan(Typeface.ITALIC),
            start,
            length,
            Spanned.SPAN_EXCLUSIVE_EXCLUSIVE,
        )
    }

    val rv = RemoteViews(context.packageName, R.layout.widget_inline_styled_text).apply {
        setTextViewText(R.id.widget_inline_styled_text, spannable)
        setTextColor(R.id.widget_inline_styled_text, theme.ink.toArgb())
        // Keeps the layout from blowing past the card height on narrower binds.
        setInt(R.id.widget_inline_styled_text, "setMaxLines", 2)
    }

    // Without `fillMaxWidth()` Glance sizes the embedded TextView to its
    // intrinsic content (longest unbroken word ≈ "Sem aulas") and the rest of
    // the phrase wraps off the visible area.
    AndroidRemoteViews(
        remoteViews = rv,
        modifier = GlanceModifier.fillMaxWidth(),
    )
}

@Composable
private fun CompletedDots(count: Int) {
    // Capped at 5 because Glance enforces a 10-child cap per container —
    // five dots emit 9 items (dot + spacer × 4 + dot).
    val capped = count.coerceIn(0, 5)
    Row(verticalAlignment = Alignment.CenterVertically) {
        repeat(capped) { idx ->
            if (idx > 0) Spacer(modifier = GlanceModifier.width(4.dp))
            Box(
                modifier = GlanceModifier
                    .size(6.dp)
                    .background(ColorProvider(MelonWidgetBrand.ok))
                    .cornerRadiusCompat(3.dp),
            ) {}
        }
    }
}
