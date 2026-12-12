package dev.forcetower.unes.wear.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.Button
import androidx.wear.compose.material3.ButtonDefaults
import androidx.wear.compose.material3.FilledTonalButton
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.OutlinedButton
import androidx.wear.compose.material3.SurfaceTransformation
import androidx.wear.compose.material3.Text
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.theme.melon
import dev.forcetower.unes.wear.ui.format.WearFormat

internal enum class ClassRowState { Done, Now, Next, Later }

internal data class ClassRowUi(
    val key: String,
    val offerId: String,
    val code: String,
    val title: String,
    val startTime: String,
    val room: String?,
    val state: ClassRowState,
)

@Composable
internal fun ClassRow(
    row: ClassRowUi,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    transformation: SurfaceTransformation? = null,
) {
    val hot = row.state == ClassRowState.Now || row.state == ClassRowState.Next
    val done = row.state == ClassRowState.Done
    val accent = MaterialTheme.melon.colors.palette.forDiscipline(row.code)
    val time = WearFormat.clock(row.startTime)
    val secondary = when {
        done -> stringResource(R.string.class_done, time)
        row.room.isNullOrBlank() -> time
        else -> stringResource(R.string.class_time_room, time, row.room)
    }
    val content: @Composable RowScope.() -> Unit = {
        Box(
            Modifier
                .size(width = 4.dp, height = 28.dp)
                .background(accent.copy(alpha = if (done) 0.55f else 1f), RoundedCornerShape(2.dp)),
        )
        Spacer(Modifier.width(9.dp))
        RowLabels(
            label = row.title,
            secondaryLabel = secondary,
            labelColor = if (done) MaterialTheme.melon.muted else MaterialTheme.colorScheme.onSurface,
            secondaryColor = if (hot) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.melon.muted,
        )
        when (row.state) {
            ClassRowState.Done -> Icon(
                imageVector = Icons.Rounded.CheckCircle,
                contentDescription = null,
                modifier = Modifier.size(16.dp),
                tint = MaterialTheme.melon.muted,
            )
            ClassRowState.Now -> StatusChip(stringResource(R.string.class_chip_now))
            ClassRowState.Next -> StatusChip(stringResource(R.string.class_chip_next))
            ClassRowState.Later -> Unit
        }
    }
    when {
        done -> OutlinedButton(
            onClick = onClick,
            modifier = modifier,
            transformation = transformation,
            content = content,
        )
        hot -> Button(
            onClick = onClick,
            modifier = modifier,
            colors = ButtonDefaults.buttonColors(
                containerColor = MaterialTheme.colorScheme.primaryContainer,
                contentColor = MaterialTheme.colorScheme.onSurface,
            ),
            transformation = transformation,
            content = content,
        )
        else -> FilledTonalButton(
            onClick = onClick,
            modifier = modifier,
            transformation = transformation,
            content = content,
        )
    }
}

@Composable
internal fun RowScope.RowLabels(
    label: String,
    secondaryLabel: String?,
    labelColor: Color = MaterialTheme.colorScheme.onSurface,
    secondaryColor: Color = MaterialTheme.melon.muted,
) {
    Column(Modifier.weight(1f)) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = labelColor,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
        )
        if (secondaryLabel != null) {
            Text(
                text = secondaryLabel,
                modifier = Modifier.padding(top = 2.dp),
                style = MaterialTheme.typography.bodySmall,
                color = secondaryColor,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
internal fun StatusChip(
    text: String,
    modifier: Modifier = Modifier,
) {
    Text(
        text = text,
        modifier = modifier
            .padding(start = 6.dp)
            .background(MaterialTheme.colorScheme.primary, RoundedCornerShape(8.dp))
            .padding(horizontal = 7.dp, vertical = 3.dp),
        style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 0.sp),
        color = MaterialTheme.colorScheme.onPrimary,
        maxLines = 1,
    )
}

@Composable
internal fun CountBadge(
    count: Int,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier = modifier
            .padding(start = 6.dp)
            .defaultMinSize(minWidth = 20.dp)
            .height(20.dp)
            .background(MaterialTheme.colorScheme.primary, CircleShape)
            .padding(horizontal = 5.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = count.toString(),
            style = MaterialTheme.typography.bodyExtraSmall,
            color = MaterialTheme.colorScheme.onPrimary,
            maxLines = 1,
        )
    }
}

@Composable
internal fun IconDisc(
    icon: ImageVector,
    containerColor: Color,
    tint: Color,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier = modifier
            .size(28.dp)
            .background(containerColor, CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        Icon(imageVector = icon, contentDescription = null, modifier = Modifier.size(16.dp), tint = tint)
    }
}
