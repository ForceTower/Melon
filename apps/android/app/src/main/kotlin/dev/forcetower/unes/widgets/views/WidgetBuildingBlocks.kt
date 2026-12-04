package dev.forcetower.unes.widgets.views

import android.graphics.Bitmap
import android.os.Build
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.appwidget.cornerRadius
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.ContentScale
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontStyle
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import dev.forcetower.unes.R
import dev.forcetower.unes.designsystem.theme.MelonWidgetBrand
import dev.forcetower.unes.designsystem.theme.MelonWidgetFonts
import dev.forcetower.unes.designsystem.theme.MelonWidgetTheme
import dev.forcetower.unes.widgets.NextClassEntry

// The fixed-color `ColorProvider` from `androidx.glance.unit` is what we want
// everywhere, not the `(day, night)` one — the widget already resolves the
// theme eagerly based on the host's UI mode.

internal object WidgetText {
    fun mono(
        size: Float,
        weight: FontWeight = FontWeight.Normal,
        color: Color,
    ): TextStyle =
        TextStyle(
            color = ColorProvider(color),
            fontSize = size.sp,
            fontWeight = weight,
            fontFamily = MelonWidgetFonts.mono,
        )

    fun serif(
        size: Float,
        color: Color,
        italic: Boolean = false,
    ): TextStyle =
        TextStyle(
            color = ColorProvider(color),
            fontSize = size.sp,
            fontWeight = FontWeight.Normal,
            fontFamily = MelonWidgetFonts.serif,
            fontStyle = if (italic) FontStyle.Italic else FontStyle.Normal,
        )

    fun sans(
        size: Float,
        color: Color,
        weight: FontWeight = FontWeight.Normal,
        italic: Boolean = false,
    ): TextStyle =
        TextStyle(
            color = ColorProvider(color),
            fontSize = size.sp,
            fontWeight = weight,
            fontFamily = MelonWidgetFonts.sans,
            fontStyle = if (italic) FontStyle.Italic else FontStyle.Normal,
        )
}

internal fun GlanceModifier.cornerRadiusCompat(radius: Dp): GlanceModifier =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        cornerRadius(radius)
    } else {
        this
    }

@Composable
internal fun CodePill(
    code: String,
    color: Color,
    size: PillSize = PillSize.Sm,
) {
    val fs = if (size == PillSize.Lg) 11f else 9.5f
    val hpad = if (size == PillSize.Lg) 9 else 7
    val vpad = if (size == PillSize.Lg) 4 else 3
    Box(
        modifier = GlanceModifier
            .background(ColorProvider(color.copy(alpha = 0.13f)))
            .cornerRadiusCompat(6.dp)
            .padding(horizontal = hpad.dp, vertical = vpad.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(text = code, style = WidgetText.mono(fs, FontWeight.Medium, color))
    }
}

internal enum class PillSize { Sm, Lg }

// Static because Glance has no animation surface; no halo because layered
// Boxes with translucent backgrounds add too much weight at the small dot scale.
@Composable
internal fun LiveDot(
    color: Color = MelonWidgetBrand.amber,
    dotSize: Int = 5,
) {
    Box(
        modifier = GlanceModifier
            .size(dotSize.dp)
            .background(ColorProvider(color))
            .cornerRadiusCompat((dotSize / 2 + 1).dp),
    ) {}
}

@Composable
internal fun HairlineDivider(theme: MelonWidgetTheme) {
    Spacer(
        modifier = GlanceModifier
            .fillMaxWidth()
            .height(1.dp)
            .background(ColorProvider(theme.line)),
    )
}

@Composable
internal fun FooterDot(theme: MelonWidgetTheme) {
    Spacer(
        modifier = GlanceModifier
            .width(1.dp)
            .height(10.dp)
            .background(ColorProvider(theme.divider)),
    )
}

// Both the outer Box and the Image take an *explicit* `size(...)` from
// `LocalSize.current`. Without that, RemoteViews can lay out the Image
// child at 0dp before the host re-measures, leaving the ImageView showing
// only the bitmap's center pixel — which on a radial-gradient bitmap looks
// like a uniform flat color.
@Composable
internal fun WidgetCardSurface(
    background: Bitmap,
    surface: androidx.compose.ui.graphics.Color,
    size: DpSize,
    cornerRadius: Int = 22,
    accentStripe: Boolean = false,
    mesh: Boolean = true,
    content: @Composable () -> Unit,
) {
    Box(
        modifier = GlanceModifier
            .size(size.width, size.height)
            .background(ColorProvider(surface))
            .cornerRadiusCompat(cornerRadius.dp),
    ) {
        if (mesh) {
            Image(
                provider = ImageProvider(background),
                contentDescription = null,
                modifier = GlanceModifier.size(size.width, size.height),
                contentScale = ContentScale.FillBounds,
            )
        }

        if (accentStripe) {
            Row(modifier = GlanceModifier.size(size.width, size.height)) {
                Spacer(
                    modifier = GlanceModifier
                        .width(3.dp)
                        .height(size.height)
                        .background(ColorProvider(MelonWidgetBrand.accentStripe)),
                )
            }
        }

        content()
    }
}

@Composable
internal fun EyebrowRow(
    text: String,
    fontSize: Float,
    color: Color,
    dotColor: Color = MelonWidgetBrand.amber,
    weight: FontWeight = FontWeight.Normal,
) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        LiveDot(color = dotColor, dotSize = (fontSize / 2f).toInt().coerceAtLeast(4))
        Spacer(modifier = GlanceModifier.width(6.dp))
        Text(
            text = text.uppercase(),
            style = WidgetText.mono(fontSize, weight, color),
            maxLines = 1,
        )
    }
}

// Flat text since Glance has no system icon font equivalent.
@Composable
internal fun MetaPair(
    room: String,
    prof: String,
    theme: MelonWidgetTheme,
    fontSize: Float,
) {
    val context = LocalContext.current
    Row(verticalAlignment = Alignment.CenterVertically) {
        if (room.isNotBlank()) {
            Text(
                text = context.getString(R.string.widget_next_class_room_format, room),
                style = WidgetText.sans(fontSize, theme.ink2),
                maxLines = 1,
            )
        }
        if (room.isNotBlank() && prof.isNotBlank()) {
            Spacer(modifier = GlanceModifier.width(10.dp))
            FooterDot(theme)
            Spacer(modifier = GlanceModifier.width(10.dp))
        }
        if (prof.isNotBlank()) {
            Text(
                text = context.getString(R.string.widget_next_class_meta_item_format, prof),
                style = WidgetText.sans(fontSize, theme.ink2),
                maxLines = 1,
            )
        }
    }
}

@Composable
internal fun TodayStrip(
    bars: List<NextClassEntry.TodayBar>,
    theme: MelonWidgetTheme,
) {
    if (bars.isEmpty()) return
    // With N bars the row emits 2N-1 children (cell + spacer + cell + …),
    // and Glance hard-caps each container at 10 children.
    val visible = if (bars.size > 5) bars.take(5) else bars
    Column {
        Text(
            text = LocalContext.current.getString(R.string.widget_next_class_today_eyebrow),
            style = WidgetText.mono(9f, FontWeight.Normal, theme.ink3),
        )
        Spacer(modifier = GlanceModifier.height(8.dp))
        Row(modifier = GlanceModifier.fillMaxWidth()) {
            visible.forEachIndexed { index, bar ->
                if (index > 0) Spacer(modifier = GlanceModifier.width(6.dp))
                TodayCell(bar = bar, theme = theme)
            }
        }
    }
}

@Composable
private fun TodayCell(
    bar: NextClassEntry.TodayBar,
    theme: MelonWidgetTheme,
) {
    val color = Color(bar.colorArgb)
    val isNext = bar.state == NextClassEntry.TodayBar.State.Next
    val isDone = bar.state == NextClassEntry.TodayBar.State.Done
    val fill = if (isNext) color.copy(alpha = 0.19f) else theme.todayCellBackground
    val width = if (isNext) 84.dp else 60.dp
    Box(
        modifier = GlanceModifier
            .width(width)
            .background(ColorProvider(fill))
            .cornerRadiusCompat(10.dp)
            .padding(horizontal = 10.dp, vertical = 8.dp),
    ) {
        Column {
            Text(
                text = bar.code,
                style = WidgetText.mono(
                    9f,
                    FontWeight.Medium,
                    color.copy(alpha = if (isDone) 0.4f else 1f),
                ),
                maxLines = 1,
            )
            Spacer(modifier = GlanceModifier.height(3.dp))
            Text(
                text = bar.time,
                style = WidgetText.mono(
                    9.5f,
                    FontWeight.Normal,
                    theme.ink3.copy(alpha = if (isDone) 0.4f else 1f),
                ),
                maxLines = 1,
            )
        }
    }
}
