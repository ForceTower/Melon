package dev.forcetower.unes.widgets.views

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceModifier
import androidx.glance.LocalSize
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.padding
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import dev.forcetower.unes.designsystem.theme.MelonWidgetTheme
import dev.forcetower.unes.widgets.NextClassEntry
import dev.forcetower.unes.widgets.NextClassState
import dev.forcetower.unes.widgets.countdownEyebrow

// Title block sits *under* the eyebrow so that, when the user makes the widget
// taller, the empty space lands between title and footer rather than the
// content drifting away from the eyebrow.
//
// Top-level Column children stay under Glance's 10-child cap by grouping
// the title pair and the footer pair into nested Columns.
@Composable
internal fun NextClassSmallContent(
    entry: NextClassEntry,
    theme: MelonWidgetTheme,
) {
    val subjectColor = Color(entry.subjectColorArgb)
    val height = LocalSize.current.height
    val tall = height >= 200.dp
    val veryTall = height >= 280.dp
    val titleSize = when {
        veryTall -> 32f
        tall -> 28f
        else -> 24f
    }

    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .padding(14.dp),
    ) {
        EyebrowRow(
            text = if (entry.state == NextClassState.InClass) "agora" else countdownEyebrow(entry),
            fontSize = 8.5f,
            color = theme.ink3,
        )

        Column(modifier = GlanceModifier.padding(top = if (tall) 16.dp else 12.dp)) {
            Text(
                text = entry.code,
                style = WidgetText.mono(9.5f, FontWeight.Medium, subjectColor),
                maxLines = 1,
            )
            Text(
                modifier = GlanceModifier.padding(top = 4.dp),
                text = if (tall) entry.title else entry.shortTitle,
                style = WidgetText.serif(titleSize, theme.ink),
                maxLines = if (veryTall) {
                    4
                } else if (tall) {
                    3
                } else {
                    2
                },
            )
            // Topic only when there's the vertical room — iOS Small doesn't
            // surface it because WidgetKit pins the family at 158pt; we have
            // the headroom on stretched binds.
            if (tall && !entry.topic.isNullOrBlank()) {
                Text(
                    modifier = GlanceModifier.padding(top = 6.dp),
                    text = "“${entry.topic}”",
                    style = WidgetText.sans(11f, theme.ink3, italic = true),
                    maxLines = 2,
                )
            }
        }

        Spacer(modifier = GlanceModifier.fillMaxWidth().defaultWeight())

        Column {
            HairlineDivider(theme)
            Row(modifier = GlanceModifier.fillMaxWidth().padding(top = 8.dp)) {
                Text(
                    text = entry.startTime,
                    style = WidgetText.mono(10f, FontWeight.Normal, theme.ink3),
                    maxLines = 1,
                )
                Spacer(modifier = GlanceModifier.defaultWeight())
                Text(
                    text = entry.room,
                    style = WidgetText.mono(10f, FontWeight.Normal, theme.ink3),
                    maxLines = 1,
                )
            }
        }
    }
}
