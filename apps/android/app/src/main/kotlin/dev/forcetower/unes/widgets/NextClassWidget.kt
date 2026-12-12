package dev.forcetower.unes.widgets

import android.content.Context
import android.content.res.Configuration
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.provideContent
import androidx.glance.layout.Box
import androidx.glance.layout.fillMaxSize
import dev.forcetower.unes.MelonActivity
import dev.forcetower.unes.designsystem.theme.MelonWidgetTheme
import dev.forcetower.unes.widgets.views.DayDoneMediumContent
import dev.forcetower.unes.widgets.views.InClassMediumContent
import dev.forcetower.unes.widgets.views.NextClassLargeContent
import dev.forcetower.unes.widgets.views.NextClassMediumContent
import dev.forcetower.unes.widgets.views.NextClassSmallContent
import dev.forcetower.unes.widgets.views.WidgetCardSurface
import kotlinx.serialization.json.Json

// Time-derived state is recomputed at every render, so a stale snapshot still
// produces a correct frame. The receiver schedules per-minute self-updates via
// `AlarmManager` while the widget is bound, so the countdown / progress bar
// tick without needing a fresh snapshot push.
internal class NextClassWidget(
    private val json: Json,
) : GlanceAppWidget() {

    // Not `Responsive`: several launchers (Pixel Launcher in particular) report
    // sizes that don't land cleanly on registered breakpoints, which leaves the
    // widget stuck on a single layout regardless of how the user resizes it.
    override val sizeMode: SizeMode = SizeMode.Exact

    override suspend fun provideGlance(
        context: Context,
        id: GlanceId,
    ) {
        provideContent {
            NextClassWidgetContent(json)
        }
    }
}

@Composable
private fun NextClassWidgetContent(json: Json) {
    val context = LocalContext.current
    val size = LocalSize.current

    // The snapshot is re-read on every Glance render pass: it's cheap, and
    // avoiding caching keeps the widget honest about clock drift between
    // pushes from the host.
    val theme = remember { resolveTheme(context) }
    val isDark = theme === MelonWidgetTheme.dark
    val entry = remember(size, isDark) { resolveEntry(context, json, isDark) }
    val background = remember(theme) { MeshBackgroundBitmap.render(theme) }

    val layout = chooseLayout(size)

    // Day-done is intentionally rendered flat (no mesh) — the calmer surface
    // signals "no plans". The Large layout routes through the upcoming hero
    // (next-day's first class) so it keeps the mesh.
    val showMesh = !(layout == WidgetLayoutChoice.Medium && entry.state == NextClassState.DayDone)

    Box(
        modifier = GlanceModifier
            .fillMaxSize()
            // Reified overload because Glance 1.1.x doesn't expose an Intent-accepting variant.
            .clickable(actionStartActivity<MelonActivity>()),
    ) {
        WidgetCardSurface(
            background = background,
            surface = theme.surface,
            size = size,
            cornerRadius = 28,
            mesh = showMesh,
        ) {
            // Large ignores `entry.state` and shows the next class, which falls
            // back to next-day's first class when the day is done.
            when (layout) {
                WidgetLayoutChoice.Large -> NextClassLargeContent(entry, theme)
                WidgetLayoutChoice.Medium -> when (entry.state) {
                    NextClassState.Upcoming -> NextClassMediumContent(entry, theme)
                    NextClassState.InClass -> InClassMediumContent(entry, theme)
                    NextClassState.DayDone -> DayDoneMediumContent(entry, theme)
                }
                WidgetLayoutChoice.Small -> NextClassSmallContent(entry, theme)
            }
        }
    }

    // A no-op (Glance reschedules automatically on every update) — kept to make
    // explicit that the composable is a single-shot render, not a long-running observer.
    LaunchedEffect(Unit) {}
}

// Width comes first: only wide binds (>= 250dp, the midpoint between Small's
// 158 and Medium's 338) get the Medium/Large layouts that assume horizontal
// real estate. Narrow binds — even when stretched tall — route to Small, which
// adapts vertically; a Large render in 230dp of width wraps mid-word and runs
// the today strip off the right edge.
private enum class WidgetLayoutChoice { Small, Medium, Large }

private fun chooseLayout(size: DpSize): WidgetLayoutChoice =
    when {
        size.width < 250.dp -> WidgetLayoutChoice.Small
        size.height < 250.dp -> WidgetLayoutChoice.Medium
        else -> WidgetLayoutChoice.Large
    }

private fun resolveEntry(
    context: Context,
    json: Json,
    isDark: Boolean,
): NextClassEntry = loadCurrentEntry(context, json, isDark) ?: NextClassEntry.placeholder

// Widgets follow the **system** appearance (not the app's theme override) per
// the iOS handoff — read it from the host context's UI mode rather than
// relying on a Compose theme that doesn't reach across the RemoteViews
// boundary.
private fun resolveTheme(context: Context): MelonWidgetTheme {
    val mode = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
    return if (mode == Configuration.UI_MODE_NIGHT_YES) MelonWidgetTheme.dark else MelonWidgetTheme.light
}
