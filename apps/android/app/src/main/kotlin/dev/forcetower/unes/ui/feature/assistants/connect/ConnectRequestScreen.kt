package dev.forcetower.unes.ui.feature.assistants.connect

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Checklist
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.filled.HourglassTop
import androidx.compose.material.icons.filled.PersonOff
import androidx.compose.material.icons.filled.TimerOff
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequest
import dev.forcetower.melon.feature.assistants.domain.model.OptionalScope
import dev.forcetower.unes.R
import dev.forcetower.unes.designsystem.foundation.fadeUpOnAppear
import dev.forcetower.unes.designsystem.theme.MelonTheme
import dev.forcetower.unes.designsystem.theme.melon
import dev.forcetower.unes.mvi.collectAsEffect
import dev.forcetower.unes.ui.feature.assistants.Monogram
import dev.forcetower.unes.ui.feature.assistants.RowColors
import dev.forcetower.unes.ui.feature.assistants.RowDivider
import dev.forcetower.unes.ui.feature.assistants.RowTitle
import dev.forcetower.unes.ui.feature.assistants.SectionCard
import dev.forcetower.unes.ui.feature.assistants.SectionGap
import dev.forcetower.unes.ui.feature.assistants.TonalTile
import dev.forcetower.unes.ui.feature.me.components.MeSectionLabel
import kotlin.time.Instant

@Composable
internal fun ConnectRequestScreen(
    code: String,
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
    bottomInset: Dp = 0.dp,
) {
    val vm: ConnectRequestViewModel = hiltViewModel()
    val state by vm.state.collectAsStateWithLifecycle()
    LaunchedEffect(code) { vm.onIntent(ConnectRequestIntent.Open(code)) }

    val snackbar = remember { SnackbarHostState() }
    val resources = LocalResources.current
    vm.effects.collectAsEffect { effect ->
        when (effect) {
            ConnectRequestEffect.ApproveFailed ->
                snackbar.showSnackbar(resources.getString(R.string.connect_approve_error))
            ConnectRequestEffect.DenyFailed ->
                snackbar.showSnackbar(resources.getString(R.string.connect_deny_error))
        }
    }

    Box(modifier = modifier.fillMaxSize()) {
        ConnectRequestContent(
            // Until this code's own claim starts, nothing of a previous code shows.
            state = if (state.code == code) state else ConnectRequestUiState(code = code),
            onBack = onBack,
            onIntent = vm::onIntent,
            bottomInset = bottomInset,
        )
        SnackbarHost(
            hostState = snackbar,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = bottomInset + 24.dp),
        )
    }
}

@Composable
private fun ConnectRequestContent(
    state: ConnectRequestUiState,
    onBack: () -> Unit,
    onIntent: (ConnectRequestIntent) -> Unit,
    bottomInset: Dp,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal))
            .windowInsetsPadding(WindowInsets.statusBars),
    ) {
        TopBar(onBack = onBack)
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = bottomInset + 16.dp),
        ) {
            Text(
                text = stringResource(R.string.connect_title),
                style = MaterialTheme.typography.displaySmall,
                color = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier
                    .padding(top = 6.dp, bottom = 18.dp)
                    .fadeUpOnAppear(delayMs = 20),
            )
            val request = state.request
            when {
                state.phase == ConnectPhase.Loading -> Loading()
                state.phase == ConnectPhase.Ready && request != null -> Ready(
                    request = request,
                    chosen = state.chosenScopes,
                    submitting = state.submitting,
                    onIntent = onIntent,
                )
                else -> Finished(
                    phase = state.phase,
                    onDone = onBack,
                    onRetry = { onIntent(ConnectRequestIntent.Retry) },
                )
            }
        }
    }
}

@Composable
private fun TopBar(onBack: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp)
            .padding(top = 4.dp),
    ) {
        IconButton(
            onClick = onBack,
            modifier = Modifier
                .offset(x = (-10).dp)
                .size(44.dp),
        ) {
            Icon(
                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                contentDescription = stringResource(R.string.connect_back),
                tint = MaterialTheme.colorScheme.onBackground,
            )
        }
    }
}

@Composable
private fun Loading() {
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 48.dp),
    ) {
        CircularProgressIndicator(strokeWidth = 2.5.dp, modifier = Modifier.size(28.dp))
    }
}

@Composable
private fun Ready(
    request: ConnectRequest,
    chosen: Set<OptionalScope>,
    submitting: Boolean,
    onIntent: (ConnectRequestIntent) -> Unit,
) {
    Column(modifier = Modifier.fadeUpOnAppear(delayMs = 60)) {
        ClientCard(request = request)
        Spacer(Modifier.height(12.dp))
        WarningNote()
        MeSectionLabel(
            label = stringResource(R.string.connect_permissions_section),
            modifier = Modifier.padding(top = SectionGap),
        )
        PermissionsCard(
            offered = request.offeredScopes,
            chosen = chosen,
            enabled = !submitting,
            onToggle = { scope, on -> onIntent(ConnectRequestIntent.ToggleScope(scope, on)) },
        )
        Spacer(Modifier.height(24.dp))
        if (submitting) {
            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(12.dp))
        }
        Button(
            onClick = { onIntent(ConnectRequestIntent.Approve) },
            enabled = !submitting,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(text = stringResource(R.string.connect_approve))
        }
        TextButton(
            onClick = { onIntent(ConnectRequestIntent.Deny) },
            enabled = !submitting,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(text = stringResource(R.string.connect_deny))
        }
    }
}

@Composable
private fun ClientCard(request: ConnectRequest) {
    val separator = stringResource(R.string.connect_device_separator)
    val device = listOf(request.browser, request.os, request.city)
        .filterNot { it.isNullOrBlank() }
        .joinToString(separator)
    SectionCard {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier
                .fillMaxWidth()
                .padding(18.dp)
                .semantics(mergeDescendants = true) {},
        ) {
            Monogram(name = request.clientName)
            Spacer(Modifier.width(14.dp))
            Column {
                // The site the sign-in returns to is the one thing the assistant can't make up.
                Text(
                    text = request.redirectHost,
                    style = MaterialTheme.typography.titleLarge,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = stringResource(R.string.connect_identifies_as, request.clientName),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.outline,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
        if (device.isNotEmpty()) {
            RowDivider()
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 18.dp, vertical = 14.dp)
                    .semantics(mergeDescendants = true) {},
            ) {
                Text(
                    text = stringResource(R.string.connect_device_label)
                        .uppercase(LocalConfiguration.current.locales[0]),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.outline,
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = device,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
            }
        }
    }
}

@Composable
private fun WarningNote() {
    val warn = MaterialTheme.melon.status.warn
    Surface(
        color = warn.copy(alpha = 0.14f),
        contentColor = MaterialTheme.colorScheme.onBackground,
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier.padding(14.dp),
        ) {
            Icon(
                imageVector = Icons.Filled.Warning,
                contentDescription = null,
                tint = warn,
                modifier = Modifier.size(20.dp),
            )
            Text(
                text = stringResource(R.string.connect_warning),
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}

@Composable
private fun PermissionsCard(
    offered: List<OptionalScope>,
    chosen: Set<OptionalScope>,
    enabled: Boolean,
    onToggle: (OptionalScope, Boolean) -> Unit,
) {
    SectionCard {
        ListItem(
            leadingContent = { ScopeTile(icon = Icons.Filled.Visibility, tone = MaterialTheme.melon.palette.teal) },
            supportingContent = { Text(text = stringResource(R.string.connect_scope_read_body)) },
            trailingContent = {
                Icon(
                    imageVector = Icons.Filled.Check,
                    contentDescription = null,
                    tint = MaterialTheme.melon.status.ok,
                )
            },
            colors = RowColors,
            modifier = Modifier.semantics(mergeDescendants = true) {},
        ) {
            RowTitle(text = stringResource(R.string.connect_scope_read_title))
        }
        offered.forEach { scope ->
            RowDivider()
            val on = scope in chosen
            ListItem(
                leadingContent = { ScopeTile(icon = scope.icon, tone = scope.tone) },
                supportingContent = { Text(text = stringResource(scope.bodyRes)) },
                trailingContent = { Switch(checked = on, onCheckedChange = null, enabled = enabled) },
                colors = RowColors,
                modifier = Modifier.toggleable(
                    value = on,
                    enabled = enabled,
                    role = Role.Switch,
                    onValueChange = { onToggle(scope, it) },
                ),
            ) {
                RowTitle(text = stringResource(scope.titleRes))
            }
        }
    }
}

@Composable
private fun ScopeTile(
    icon: ImageVector,
    tone: Color,
) {
    TonalTile(tone = tone) {
        Icon(imageVector = icon, contentDescription = null, modifier = Modifier.size(20.dp))
    }
}

private val OptionalScope.icon: ImageVector
    get() = when (this) {
        OptionalScope.Materials -> Icons.Filled.UploadFile
        OptionalScope.Profile -> Icons.Filled.Badge
        OptionalScope.Personal -> Icons.Filled.Checklist
    }

private val OptionalScope.tone: Color
    @Composable get() = when (this) {
        OptionalScope.Materials -> MaterialTheme.melon.palette.amber
        OptionalScope.Profile -> MaterialTheme.melon.palette.sky
        OptionalScope.Personal -> MaterialTheme.melon.palette.jade
    }

private val OptionalScope.titleRes: Int
    get() = when (this) {
        OptionalScope.Materials -> R.string.connect_scope_materials_title
        OptionalScope.Profile -> R.string.connect_scope_profile_title
        OptionalScope.Personal -> R.string.connect_scope_personal_title
    }

private val OptionalScope.bodyRes: Int
    get() = when (this) {
        OptionalScope.Materials -> R.string.connect_scope_materials_body
        OptionalScope.Profile -> R.string.connect_scope_profile_body
        OptionalScope.Personal -> R.string.connect_scope_personal_body
    }

@Composable
private fun Finished(
    phase: ConnectPhase,
    onDone: () -> Unit,
    onRetry: () -> Unit,
) {
    val status = MaterialTheme.melon.status
    val (icon, tone) = when (phase) {
        ConnectPhase.Approved -> Icons.Filled.CheckCircle to status.ok
        ConnectPhase.Denied -> Icons.Filled.Block to MaterialTheme.melon.palette.violet
        ConnectPhase.Expired -> Icons.Filled.TimerOff to status.warn
        ConnectPhase.ClaimedByAnother -> Icons.Filled.PersonOff to status.bad
        ConnectPhase.RateLimited -> Icons.Filled.HourglassTop to status.warn
        else -> Icons.Filled.CloudOff to status.bad
    }
    val (titleRes, bodyRes) = when (phase) {
        ConnectPhase.Approved -> R.string.connect_approved_title to R.string.connect_approved_body
        ConnectPhase.Denied -> R.string.connect_denied_title to R.string.connect_denied_body
        ConnectPhase.Expired -> R.string.connect_expired_title to R.string.connect_expired_body
        ConnectPhase.ClaimedByAnother -> R.string.connect_claimed_title to R.string.connect_claimed_body
        ConnectPhase.RateLimited -> R.string.connect_rate_limited_title to R.string.connect_rate_limited_body
        else -> R.string.connect_failed_title to R.string.connect_failed_body
    }
    Column(modifier = Modifier.fadeUpOnAppear(delayMs = 60)) {
        SectionCard {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp, vertical = 26.dp)
                    .semantics(mergeDescendants = true) {},
            ) {
                ScopeTile(icon = icon, tone = tone)
                Spacer(Modifier.height(14.dp))
                Text(
                    text = stringResource(titleRes),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                    textAlign = TextAlign.Center,
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = stringResource(bodyRes),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.outline,
                    textAlign = TextAlign.Center,
                )
            }
        }
        Spacer(Modifier.height(20.dp))
        if (phase == ConnectPhase.Failed) {
            Button(onClick = onRetry, modifier = Modifier.fillMaxWidth()) {
                Text(text = stringResource(R.string.connect_retry))
            }
            TextButton(onClick = onDone, modifier = Modifier.fillMaxWidth()) {
                Text(text = stringResource(R.string.connect_done))
            }
        } else {
            Button(onClick = onDone, modifier = Modifier.fillMaxWidth()) {
                Text(text = stringResource(R.string.connect_done))
            }
        }
    }
}

private val PreviewRequest = ConnectRequest(
    id = "6d2f8a41-3c7e-4b9a-a1d5-0e8c7f2b4a96",
    clientName = "Claude",
    redirectHost = "claude.ai",
    offeredScopes = OptionalScope.entries,
    browser = "Chrome",
    os = "macOS",
    city = "Feira de Santana",
    expiresAt = Instant.parse("2026-10-02T13:05:00Z"),
)

@Preview
@Composable
private fun ConnectRequestReadyPreview() {
    MelonTheme {
        ConnectRequestContent(
            state = ConnectRequestUiState(
                code = "code",
                phase = ConnectPhase.Ready,
                request = PreviewRequest,
                chosenScopes = setOf(OptionalScope.Personal),
            ),
            onBack = {},
            onIntent = {},
            bottomInset = 0.dp,
        )
    }
}

@Preview
@Composable
private fun ConnectRequestApprovedPreview() {
    MelonTheme {
        ConnectRequestContent(
            state = ConnectRequestUiState(code = "code", phase = ConnectPhase.Approved, request = PreviewRequest),
            onBack = {},
            onIntent = {},
            bottomInset = 0.dp,
        )
    }
}
