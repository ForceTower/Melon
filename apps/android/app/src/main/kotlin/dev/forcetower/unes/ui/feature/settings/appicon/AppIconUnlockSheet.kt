package dev.forcetower.unes.ui.feature.settings.appicon

import androidx.annotation.StringRes
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.forcetower.unes.R
import dev.forcetower.unes.appicon.AppIcon
import dev.forcetower.unes.designsystem.components.MelonPrimaryButton
import dev.forcetower.unes.designsystem.components.rememberExpandedSheetState
import dev.forcetower.unes.designsystem.theme.MelonTheme
import dev.forcetower.unes.ui.feature.settings.components.AppIconArt
import dev.forcetower.unes.ui.feature.settings.components.labelRes

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun AppIconUnlockSheet(
    icons: List<AppIcon>,
    onUse: (AppIcon) -> Unit,
    onDismiss: () -> Unit,
) {
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberExpandedSheetState(),
        containerColor = MaterialTheme.colorScheme.surface,
    ) {
        AppIconUnlockContent(icons = icons, onUse = onUse, onDone = onDismiss)
    }
}

@Composable
private fun AppIconUnlockContent(
    icons: List<AppIcon>,
    onUse: (AppIcon) -> Unit,
    onDone: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp)
            .padding(top = 4.dp, bottom = 28.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Icon(
                imageVector = Icons.Filled.AutoAwesome,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(14.dp),
            )
            Text(
                text = stringResource(R.string.settings_app_icon_unlocked_eyebrow).uppercase(),
                style = MaterialTheme.typography.labelMedium.copy(
                    fontSize = 11.5.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 0.8.sp,
                ),
                color = MaterialTheme.colorScheme.primary,
            )
        }
        Spacer(Modifier.height(6.dp))
        Text(
            text = stringResource(R.string.settings_app_icon_unlocked_title),
            style = MaterialTheme.typography.headlineSmall,
            color = MaterialTheme.colorScheme.onBackground,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(18.dp))
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            icons.forEach { icon -> UnlockedIconRow(icon = icon, onUse = { onUse(icon) }) }
        }
        Spacer(Modifier.height(16.dp))
        MelonPrimaryButton(
            text = stringResource(R.string.settings_app_icon_done),
            onClick = onDone,
            showsArrow = false,
        )
    }
}

@Composable
private fun UnlockedIconRow(
    icon: AppIcon,
    onUse: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(MaterialTheme.colorScheme.surfaceVariant)
            .padding(14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        AppIconArt(icon = icon, size = 60.dp)
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = stringResource(icon.labelRes()),
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                color = MaterialTheme.colorScheme.onBackground,
            )
            icon.descriptionRes()?.let { description ->
                Spacer(Modifier.height(2.dp))
                Text(
                    text = stringResource(description),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.outline,
                )
            }
        }
        val accent = MaterialTheme.colorScheme.primary
        Text(
            text = stringResource(R.string.settings_app_icon_use),
            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold),
            color = accent,
            modifier = Modifier
                .clip(CircleShape)
                .border(1.dp, accent, CircleShape)
                .clickable(role = Role.Button, onClick = onUse)
                .padding(horizontal = 15.dp, vertical = 7.dp),
        )
    }
}

@StringRes
private fun AppIcon.descriptionRes(): Int? =
    when (this) {
        AppIcon.Aurora -> null
        AppIcon.NowShip -> R.string.settings_app_icon_now_ship_description
    }

@Preview
@Composable
private fun AppIconUnlockContentPreview() {
    MelonTheme {
        Column(modifier = Modifier.background(MaterialTheme.colorScheme.surface)) {
            AppIconUnlockContent(icons = listOf(AppIcon.NowShip), onUse = {}, onDone = {})
        }
    }
}
