package dev.forcetower.unes.ui.feature.retrospective

import androidx.compose.animation.core.withInfiniteAnimationFrameNanos
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.forcetower.unes.R
import dev.forcetower.unes.designsystem.foundation.Mesh
import dev.forcetower.unes.designsystem.foundation.MeshChip
import dev.forcetower.unes.designsystem.foundation.MeshVariant
import dev.forcetower.unes.designsystem.theme.MelonTheme
import dev.forcetower.unes.designsystem.theme.melon

// Celebratory until the story is seen (and dismissable until then); a slim
// "tap to rewatch" row for the rest of the window.
@Composable
internal fun RetrospectiveBanner(
    semesterLabel: String,
    seen: Boolean,
    onOpen: () -> Unit,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
) {
    if (seen) {
        RetrospectiveSlimRow(semesterLabel = semesterLabel, onOpen = onOpen, modifier = modifier)
    } else {
        RetrospectiveAnnouncement(
            semesterLabel = semesterLabel,
            onOpen = onOpen,
            onDismiss = onDismiss,
            modifier = modifier,
        )
    }
}

@Composable
private fun RetrospectiveAnnouncement(
    semesterLabel: String,
    onOpen: () -> Unit,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val retro = MaterialTheme.melon.retro
    val veil = MaterialTheme.melon.fixed.nightVeil
    val shape = RoundedCornerShape(28.dp)
    Box(
        modifier = modifier
            .fillMaxWidth()
            .shadow(16.dp, shape)
            .clip(shape)
            .background(retro.bannerNight),
    ) {
        Mesh(variant = MeshVariant.Warm, modifier = Modifier.matchParentSize())
        Box(
            modifier = Modifier
                .matchParentSize()
                .background(Brush.linearGradient(listOf(veil.copy(alpha = 0.08f), veil.copy(alpha = 0.66f)))),
        )
        RetroConfetti(modifier = Modifier.matchParentSize())

        Column(modifier = Modifier.padding(start = 19.dp, top = 18.dp, end = 19.dp, bottom = 19.dp)) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    modifier = Modifier
                        .size(7.dp)
                        .background(retro.rise, CircleShape),
                )
                Text(
                    text = stringResource(R.string.retro_banner_eyebrow).uppercased(),
                    style = retroText(11.5.sp, FontWeight.Bold, tracking = 1.1.sp),
                    color = retro.onNight.copy(alpha = 0.9f),
                )
            }
            Row(
                modifier = Modifier.padding(top = 18.dp),
                horizontalArrangement = Arrangement.spacedBy(14.dp),
                verticalAlignment = Alignment.Bottom,
            ) {
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        text = stringResource(R.string.retro_banner_title),
                        style = retroText(25.sp, FontWeight.ExtraBold, tracking = (-0.9).sp, lineHeight = 27.sp),
                        color = retro.onNight,
                    )
                    Text(
                        text = stringResource(R.string.retro_banner_sub, semesterLabel),
                        style = retroText(14.sp, FontWeight.Medium, lineHeight = 19.sp),
                        color = retro.onNight.copy(alpha = 0.82f),
                        modifier = Modifier.widthIn(max = 230.dp),
                    )
                }
                Text(
                    text = semesterLabel,
                    style = retroText(40.sp, FontWeight.ExtraBold, tracking = (-2).sp, lineHeight = 42.sp),
                    color = retro.onNight,
                )
            }
            Button(
                onClick = onOpen,
                modifier = Modifier
                    .padding(top = 18.dp)
                    .fillMaxWidth()
                    .height(48.dp),
                colors = ButtonDefaults.buttonColors(containerColor = retro.onNight, contentColor = retro.onPaper),
            ) {
                Text(
                    text = stringResource(R.string.retro_banner_cta),
                    style = retroText(15.5.sp, FontWeight.Bold, tracking = (-0.2).sp),
                )
                Spacer(Modifier.width(8.dp))
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                    contentDescription = null,
                    modifier = Modifier.size(16.dp),
                )
            }
        }

        FilledIconButton(
            onClick = onDismiss,
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(12.dp)
                .size(28.dp),
            colors = IconButtonDefaults.filledIconButtonColors(
                containerColor = retro.onNight.copy(alpha = 0.18f),
                contentColor = retro.onNight,
            ),
        ) {
            Icon(
                imageVector = Icons.Rounded.Close,
                contentDescription = stringResource(R.string.retro_banner_dismiss_a11y),
                modifier = Modifier.size(14.dp),
            )
        }
    }
}

@Composable
private fun RetrospectiveSlimRow(
    semesterLabel: String,
    onOpen: () -> Unit,
    modifier: Modifier = Modifier,
) {
    OutlinedCard(
        onClick = onOpen,
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(22.dp),
        colors = CardDefaults.outlinedCardColors(containerColor = MaterialTheme.melon.surface.card),
        border = BorderStroke(1.dp, MaterialTheme.melon.surface.cardLine),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 15.dp, vertical = 13.dp),
            horizontalArrangement = Arrangement.spacedBy(13.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            MeshChip(variant = MeshVariant.Warm, size = 46.dp, cornerRadius = 15.dp)
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
                Text(
                    text = stringResource(R.string.retro_banner_seen_title, semesterLabel),
                    style = MaterialTheme.typography.titleSmall.copy(
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = (-0.3).sp,
                    ),
                    color = MaterialTheme.colorScheme.onSurface,
                )
                Text(
                    text = stringResource(R.string.retro_banner_seen_sub),
                    style = MaterialTheme.typography.bodySmall.copy(fontSize = 13.sp, fontWeight = FontWeight.Medium),
                    color = MaterialTheme.colorScheme.outline,
                )
            }
            Box(
                modifier = Modifier
                    .size(30.dp)
                    .background(MaterialTheme.colorScheme.surfaceContainer, CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowRight,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.outline,
                    modifier = Modifier.size(18.dp),
                )
            }
        }
    }
}

private data class Fleck(
    val x: Float,
    val color: Color,
    val periodSeconds: Float,
    val driftDp: Float,
)

// Decorative only, so it stays out when the system removes animations.
@Composable
private fun RetroConfetti(modifier: Modifier = Modifier) {
    if (rememberSystemReduceMotion()) return
    val brand = MaterialTheme.melon.brand
    val rise = MaterialTheme.melon.retro.rise
    val flecks = remember(brand, rise) {
        listOf(
            Fleck(0.12f, brand.amber, 3.0f, -30f),
            Fleck(0.34f, rise, 3.3f, 18f),
            Fleck(0.58f, brand.coral, 3.6f, -12f),
            Fleck(0.80f, brand.peach, 3.9f, 24f),
            Fleck(0.92f, brand.magenta, 4.2f, -20f),
        )
    }
    var seconds by remember { mutableFloatStateOf(0f) }
    LaunchedEffect(Unit) {
        val start = withInfiniteAnimationFrameNanos { it }
        while (true) {
            withInfiniteAnimationFrameNanos { now -> seconds = (now - start) / 1_000_000_000f }
        }
    }
    Canvas(modifier = modifier) {
        val fleckSize = Size(7.dp.toPx(), 9.dp.toPx())
        val corner = CornerRadius(2.dp.toPx())
        flecks.forEach { fleck ->
            val progress = (seconds / fleck.periodSeconds) % 1f
            val x = fleck.x * size.width + fleck.driftDp.dp.toPx() * progress
            val y = -10.dp.toPx() + (size.height + 20.dp.toPx()) * progress
            val alpha = if (progress < 0.12f) progress / 0.12f else 1f - progress
            translate(left = x, top = y) {
                rotate(degrees = 400f * progress, pivot = Offset.Zero) {
                    drawRoundRect(
                        color = fleck.color,
                        topLeft = Offset(-fleckSize.width / 2f, -fleckSize.height / 2f),
                        size = fleckSize,
                        cornerRadius = corner,
                        alpha = alpha,
                    )
                }
            }
        }
    }
}

@Preview
@Composable
private fun RetrospectiveBannerPreview() {
    MelonTheme {
        Column(
            modifier = Modifier
                .background(MaterialTheme.colorScheme.background)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            RetrospectiveBanner(semesterLabel = "2026.1", seen = false, onOpen = {}, onDismiss = {})
            RetrospectiveBanner(semesterLabel = "2026.1", seen = true, onOpen = {}, onDismiss = {})
        }
    }
}
