package dev.forcetower.unes.wear.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.wear.compose.material3.CircularProgressIndicator
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.ScreenScaffold
import androidx.wear.compose.material3.Text
import dev.forcetower.unes.wear.theme.melon

@Composable
internal fun LoadingScreen() {
    ScreenScaffold {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(Modifier.size(32.dp))
        }
    }
}

@Composable
internal fun NoticeScreen(
    body: String,
    title: String? = null,
    icon: ImageVector? = null,
    edgeButton: (@Composable BoxScope.() -> Unit)? = null,
) {
    if (edgeButton == null) {
        ScreenScaffold {
            Notice(body, title, icon, Modifier.fillMaxSize().padding(horizontal = 24.dp))
        }
    } else {
        // A list, so a long body scrolls clear of the button on a small screen.
        WearListScreen(edgeButton = edgeButton) {
            item(key = "notice") { Notice(body, title, icon, Modifier.padding(horizontal = 12.dp)) }
        }
    }
}

@Composable
private fun Notice(
    body: String,
    title: String?,
    icon: ImageVector?,
    modifier: Modifier,
) {
    Column(
        modifier = modifier,
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (icon != null) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                modifier = Modifier.padding(bottom = 8.dp).size(26.dp),
                tint = MaterialTheme.colorScheme.primary,
            )
        }
        if (title != null) {
            Text(
                text = title,
                modifier = Modifier.padding(bottom = 4.dp),
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurface,
                textAlign = TextAlign.Center,
            )
        }
        Text(
            text = body,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.melon.muted,
            textAlign = TextAlign.Center,
        )
    }
}
