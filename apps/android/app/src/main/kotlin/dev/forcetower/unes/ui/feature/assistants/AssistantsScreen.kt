package dev.forcetower.unes.ui.feature.assistants

import android.content.ClipData
import android.content.ClipboardManager
import android.os.Build
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Assistant
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import dev.forcetower.unes.R
import dev.forcetower.unes.designsystem.foundation.Mesh
import dev.forcetower.unes.designsystem.foundation.MeshVariant
import dev.forcetower.unes.designsystem.foundation.PinnedHeaderHairline
import dev.forcetower.unes.designsystem.foundation.fadeUpOnAppear
import dev.forcetower.unes.designsystem.theme.MelonTheme
import dev.forcetower.unes.designsystem.theme.melon
import dev.forcetower.unes.designsystem.theme.monoFontFamily
import dev.forcetower.unes.mvi.collectAsEffect
import dev.forcetower.unes.ui.feature.me.components.MeSectionLabel
import java.time.LocalDate
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Instant
import kotlinx.coroutines.launch

@Composable
internal fun AssistantsScreen(
    onBack: () -> Unit,
    onOpenConnectRequest: (String) -> Unit,
    modifier: Modifier = Modifier,
    bottomInset: Dp = 0.dp,
) {
    val vm: AssistantsViewModel = hiltViewModel()
    val state by vm.state.collectAsStateWithLifecycle()

    // The ViewModel outlives this screen, so its `init` load runs once: every
    // later appearance re-syncs quietly to pick up assistants connected or
    // disconnected elsewhere.
    LifecycleEventEffect(Lifecycle.Event.ON_START) { vm.onIntent(AssistantsIntent.Refresh) }

    val snackbar = remember { SnackbarHostState() }
    val resources = LocalResources.current
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    val uriHandler = LocalUriHandler.current
    val address = stringResource(R.string.assistants_connector_address)
    val siteUrl = stringResource(R.string.assistants_site_url)

    vm.effects.collectAsEffect { effect ->
        when (effect) {
            AssistantsEffect.DisconnectFailed ->
                snackbar.showSnackbar(resources.getString(R.string.assistants_disconnect_error))
            is AssistantsEffect.OpenConnectRequest -> onOpenConnectRequest(effect.code)
            AssistantsEffect.ScanNotOurs ->
                snackbar.showSnackbar(resources.getString(R.string.assistants_scan_not_ours))
        }
    }

    // Google's code scanner draws its own camera screen and needs no camera permission.
    val scanOptions = remember {
        GmsBarcodeScannerOptions.Builder()
            .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
            .build()
    }
    val onScan: () -> Unit = {
        GmsBarcodeScanning.getClient(context, scanOptions)
            .startScan()
            .addOnSuccessListener { barcode -> barcode.rawValue?.let { vm.onIntent(AssistantsIntent.Scanned(it)) } }
            .addOnFailureListener {
                scope.launch { snackbar.showSnackbar(resources.getString(R.string.assistants_scan_unavailable)) }
            }
    }

    Box(modifier = modifier.fillMaxSize()) {
        AssistantsContent(
            state = state,
            onBack = onBack,
            onIntent = vm::onIntent,
            onCopyAddress = {
                context.getSystemService(ClipboardManager::class.java)
                    ?.setPrimaryClip(ClipData.newPlainText(null, address))
                // Android 13 and later confirm a copy with the system's own overlay.
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
                    scope.launch { snackbar.showSnackbar(resources.getString(R.string.assistants_address_copied)) }
                }
            },
            onOpenSite = {
                val _ = runCatching { uriHandler.openUri(siteUrl) }
            },
            onScan = onScan,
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
private fun AssistantsContent(
    state: AssistantsUiState,
    onBack: () -> Unit,
    onIntent: (AssistantsIntent) -> Unit,
    onCopyAddress: () -> Unit,
    onOpenSite: () -> Unit,
    onScan: () -> Unit,
    bottomInset: Dp,
) {
    val listedAt = state.checkedAt.takeIf { state.hasConnections }
    val scrollState = rememberScrollState()
    val scrolled by remember { derivedStateOf { scrollState.value > 0 } }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal))
            .windowInsetsPadding(WindowInsets.statusBars),
    ) {
        AssistantsTopBar(onBack = onBack, modifier = Modifier.fadeUpOnAppear(delayMs = 20))
        PinnedHeaderHairline(scrolled = scrolled)

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(scrollState)
                .padding(horizontal = 20.dp)
                .padding(bottom = bottomInset + 16.dp),
        ) {
            AssistantsHeader(
                connectedCount = if (listedAt == null) 0 else state.assistants.size,
                modifier = Modifier.fadeUpOnAppear(delayMs = 40),
            )

            Column(modifier = Modifier.fadeUpOnAppear(delayMs = 80)) {
                if (listedAt != null) {
                    SectionLabel(R.string.assistants_connected_section, first = true)
                    ConnectedCard(
                        assistants = state.assistants,
                        disconnectingIds = state.disconnectingIds,
                        now = listedAt,
                        onDisconnect = { onIntent(AssistantsIntent.RequestDisconnect(it)) },
                    )
                    Footnote()
                    SectionLabel(R.string.assistants_connect_another_section)
                    AddressCard(onCopy = onCopyAddress)
                } else {
                    ExampleCard()
                    Spacer(Modifier.height(SectionGap))
                    AddressCard(onCopy = onCopyAddress)
                }
                if (state.canScan) {
                    Spacer(Modifier.height(12.dp))
                    ScanCard(onScan = onScan)
                }

                SectionLabel(R.string.assistants_steps_section)
                GuideSelector(selected = state.guide, onSelect = { onIntent(AssistantsIntent.SelectGuide(it)) })
                Spacer(Modifier.height(10.dp))
                StepsCard(steps = state.guide.steps)

                SectionLabel(R.string.assistants_control_section)
                ControlCard()

                if (listedAt == null) {
                    SectionLabel(R.string.assistants_connected_section)
                    when {
                        state.loading -> LoadingCard()
                        state.loadError -> LoadErrorCard(onRetry = { onIntent(AssistantsIntent.Load) })
                        else -> EmptyCard()
                    }
                }

                TextButton(
                    onClick = onOpenSite,
                    modifier = Modifier
                        .align(Alignment.CenterHorizontally)
                        .padding(top = 12.dp),
                ) {
                    Text(text = stringResource(R.string.assistants_site_link))
                }
            }
        }
    }

    state.confirmTarget?.let { target ->
        DisconnectDialog(
            name = target.name,
            onConfirm = { onIntent(AssistantsIntent.ConfirmDisconnect) },
            onDismiss = { onIntent(AssistantsIntent.CancelDisconnect) },
        )
    }
}

@Composable
private fun AssistantsTopBar(
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier = modifier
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
                contentDescription = stringResource(R.string.assistants_back),
                tint = MaterialTheme.colorScheme.onBackground,
            )
        }
    }
}

@Composable
private fun AssistantsHeader(
    connectedCount: Int,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(top = 6.dp, bottom = 18.dp),
    ) {
        Text(
            text = stringResource(R.string.assistants_title),
            style = MaterialTheme.typography.displaySmall,
            color = MaterialTheme.colorScheme.onBackground,
        )
        Spacer(Modifier.height(10.dp))
        Text(
            text = if (connectedCount == 0) {
                stringResource(R.string.assistants_intro)
            } else {
                pluralStringResource(R.plurals.assistants_connected_count, connectedCount, connectedCount)
            },
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.outline,
        )
    }
}

@Composable
private fun SectionLabel(
    labelRes: Int,
    first: Boolean = false,
) {
    MeSectionLabel(
        label = stringResource(labelRes),
        modifier = Modifier.padding(top = if (first) 0.dp else SectionGap),
    )
}

@Composable
private fun ExampleCard() {
    val fixed = MaterialTheme.melon.fixed
    Card(
        shape = CardShape,
        colors = CardDefaults.cardColors(containerColor = fixed.heroNight, contentColor = fixed.onHero),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Box {
            Mesh(variant = MeshVariant.Hero, modifier = Modifier.matchParentSize())
            Box(
                modifier = Modifier
                    .matchParentSize()
                    .background(
                        Brush.verticalGradient(
                            0f to fixed.heroVeil.copy(alpha = 0.28f),
                            1f to fixed.heroVeil.copy(alpha = 0.34f),
                        ),
                    ),
            )
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = stringResource(R.string.assistants_example_label)
                        .uppercase(LocalConfiguration.current.locales[0]),
                    style = MaterialTheme.typography.labelSmall,
                )
                ExampleBubble(
                    text = stringResource(R.string.assistants_example_question),
                    color = fixed.surfaceLight,
                    contentColor = fixed.onSurfaceLight,
                    shape = RoundedCornerShape(topStart = 18.dp, topEnd = 18.dp, bottomStart = 18.dp, bottomEnd = 6.dp),
                    modifier = Modifier.align(Alignment.End),
                )
                ExampleBubble(
                    text = stringResource(R.string.assistants_example_answer),
                    color = fixed.heroVeil.copy(alpha = 0.72f),
                    contentColor = fixed.onHero,
                    shape = RoundedCornerShape(topStart = 18.dp, topEnd = 18.dp, bottomStart = 6.dp, bottomEnd = 18.dp),
                    modifier = Modifier.align(Alignment.Start),
                )
            }
        }
    }
}

@Composable
private fun ExampleBubble(
    text: String,
    color: Color,
    contentColor: Color,
    shape: RoundedCornerShape,
    modifier: Modifier = Modifier,
) {
    Surface(
        color = color,
        contentColor = contentColor,
        shape = shape,
        modifier = modifier.widthIn(max = 300.dp),
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.bodyMedium,
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
        )
    }
}

@Composable
private fun AddressCard(onCopy: () -> Unit) {
    OutlinedCard(
        shape = CardShape,
        colors = CardDefaults.outlinedCardColors(containerColor = MaterialTheme.melon.surface.card),
        border = BorderStroke(1.dp, MaterialTheme.melon.surface.line),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(
                text = stringResource(R.string.assistants_address_label)
                    .uppercase(LocalConfiguration.current.locales[0]),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.outline,
            )
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    text = stringResource(R.string.assistants_connector_address),
                    style = MaterialTheme.typography.bodyMedium.copy(
                        fontFamily = MaterialTheme.typography.monoFontFamily,
                    ),
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                )
            }
            Button(
                onClick = onCopy,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Icon(
                    imageVector = Icons.Filled.ContentCopy,
                    contentDescription = null,
                    modifier = Modifier.size(ButtonDefaults.IconSize),
                )
                Spacer(Modifier.size(ButtonDefaults.IconSpacing))
                Text(text = stringResource(R.string.assistants_address_copy))
            }
        }
    }
}

@Composable
private fun ScanCard(onScan: () -> Unit) {
    OutlinedCard(
        shape = CardShape,
        colors = CardDefaults.outlinedCardColors(containerColor = MaterialTheme.melon.surface.card),
        border = BorderStroke(1.dp, MaterialTheme.melon.surface.line),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(
                text = stringResource(R.string.assistants_scan_label)
                    .uppercase(LocalConfiguration.current.locales[0]),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.outline,
            )
            Text(
                text = stringResource(R.string.assistants_scan_body),
                style = MaterialTheme.typography.bodyMedium,
            )
            OutlinedButton(
                onClick = onScan,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Icon(
                    imageVector = Icons.Filled.QrCodeScanner,
                    contentDescription = null,
                    modifier = Modifier.size(ButtonDefaults.IconSize),
                )
                Spacer(Modifier.size(ButtonDefaults.IconSpacing))
                Text(text = stringResource(R.string.assistants_scan_action))
            }
        }
    }
}

@Composable
private fun GuideSelector(
    selected: AssistantGuide,
    onSelect: (AssistantGuide) -> Unit,
) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        modifier = Modifier
            .fillMaxWidth()
            .selectableGroup(),
    ) {
        AssistantGuide.entries.forEach { guide ->
            FilterChip(
                selected = guide == selected,
                onClick = { onSelect(guide) },
                label = { Text(text = stringResource(guide.labelRes)) },
            )
        }
    }
}

@Composable
private fun StepsCard(steps: List<AssistantStep>) {
    SectionCard {
        steps.forEachIndexed { index, step ->
            if (index > 0) RowDivider()
            ListItem(
                leadingContent = { StepNumber(number = index + 1) },
                supportingContent = { Text(text = stringResource(step.bodyRes)) },
                colors = RowColors,
                modifier = Modifier.semantics(mergeDescendants = true) {},
            ) {
                RowTitle(text = stringResource(step.titleRes))
            }
        }
    }
}

@Composable
private fun StepNumber(number: Int) {
    Surface(
        color = MaterialTheme.colorScheme.primary,
        contentColor = MaterialTheme.colorScheme.onPrimary,
        shape = CircleShape,
        modifier = Modifier.size(28.dp),
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text(text = number.toString(), style = MaterialTheme.typography.labelLarge)
        }
    }
}

@Composable
private fun ControlCard() {
    val palette = MaterialTheme.melon.palette
    SectionCard {
        ControlRow(
            icon = Icons.Filled.Visibility,
            tone = palette.teal,
            titleRes = R.string.assistants_control_read_title,
            bodyRes = R.string.assistants_control_read_body,
        )
        RowDivider()
        ControlRow(
            icon = Icons.Filled.Lock,
            tone = palette.violet,
            titleRes = R.string.assistants_control_password_title,
            bodyRes = R.string.assistants_control_password_body,
        )
    }
}

@Composable
private fun ControlRow(
    icon: ImageVector,
    tone: Color,
    titleRes: Int,
    bodyRes: Int,
) {
    ListItem(
        leadingContent = {
            TonalTile(tone = tone) {
                Icon(imageVector = icon, contentDescription = null, modifier = Modifier.size(20.dp))
            }
        },
        supportingContent = { Text(text = stringResource(bodyRes)) },
        colors = RowColors,
        modifier = Modifier.semantics(mergeDescendants = true) {},
    ) {
        RowTitle(text = stringResource(titleRes))
    }
}

@Composable
private fun ConnectedCard(
    assistants: List<ConnectedAssistant>,
    disconnectingIds: Set<String>,
    now: Instant,
    onDisconnect: (String) -> Unit,
) {
    SectionCard {
        assistants.forEachIndexed { index, assistant ->
            if (index > 0) RowDivider()
            ConnectedRow(
                assistant = assistant,
                disconnecting = assistant.id in disconnectingIds,
                now = now,
                onDisconnect = { onDisconnect(assistant.id) },
            )
        }
    }
}

@Composable
private fun ConnectedRow(
    assistant: ConnectedAssistant,
    disconnecting: Boolean,
    now: Instant,
    onDisconnect: () -> Unit,
) {
    val disconnectLabel = stringResource(R.string.assistants_disconnect_named, assistant.name)
    ListItem(
        supportingContent = {
            Column {
                Text(text = assistantPermissionsLine(assistant.permissionCount))
                Text(
                    text = assistantDetailLine(assistant, now),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.outline,
                )
            }
        },
        leadingContent = { Monogram(name = assistant.name) },
        trailingContent = {
            if (disconnecting) {
                CircularProgressIndicator(
                    strokeWidth = 2.5.dp,
                    modifier = Modifier
                        .padding(horizontal = 12.dp)
                        .size(24.dp),
                )
            } else {
                TextButton(
                    onClick = onDisconnect,
                    colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.melon.status.bad),
                    modifier = Modifier.semantics { contentDescription = disconnectLabel },
                ) {
                    // Buttons merge the ambient text style, and the trailing slot's is tracked.
                    Text(
                        text = stringResource(R.string.assistants_disconnect),
                        style = MaterialTheme.typography.labelLarge,
                    )
                }
            }
        },
        colors = RowColors,
        modifier = Modifier.semantics(mergeDescendants = true) {},
    ) {
        RowTitle(text = assistant.name, maxLines = 1)
    }
}

// A letter, never the assistant's logo: the name is whatever the client reported.
@Composable
internal fun Monogram(name: String) {
    val initial = name.trim().take(1)
    TonalTile(
        tone = MaterialTheme.melon.palette.violet,
        modifier = Modifier.clearAndSetSemantics {},
    ) {
        if (initial.isEmpty()) {
            Icon(imageVector = Icons.Filled.Assistant, contentDescription = null, modifier = Modifier.size(20.dp))
        } else {
            Text(
                text = initial.uppercase(LocalConfiguration.current.locales[0]),
                style = MaterialTheme.typography.titleMedium,
            )
        }
    }
}

@Composable
internal fun TonalTile(
    tone: Color,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    Surface(
        color = tone.copy(alpha = 0.20f),
        contentColor = tone,
        shape = RoundedCornerShape(12.dp),
        modifier = modifier.size(40.dp),
    ) {
        Box(contentAlignment = Alignment.Center) { content() }
    }
}

@Composable
private fun Footnote() {
    Text(
        text = stringResource(R.string.assistants_footnote),
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.outline,
        modifier = Modifier.padding(horizontal = 4.dp, vertical = 12.dp),
    )
}

@Composable
private fun LoadingCard() {
    SectionCard {
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 30.dp),
        ) {
            CircularProgressIndicator(strokeWidth = 2.5.dp, modifier = Modifier.size(28.dp))
        }
    }
}

@Composable
private fun LoadErrorCard(onRetry: () -> Unit) {
    SectionCard {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp, vertical = 20.dp),
        ) {
            Text(
                text = stringResource(R.string.assistants_load_error),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.outline,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(4.dp))
            TextButton(onClick = onRetry) {
                Text(text = stringResource(R.string.assistants_retry))
            }
        }
    }
}

@Composable
private fun EmptyCard() {
    OutlinedCard(
        shape = CardShape,
        colors = CardDefaults.outlinedCardColors(containerColor = Color.Transparent),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp, vertical = 26.dp),
        ) {
            Text(
                text = stringResource(R.string.assistants_empty_title),
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onBackground,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(6.dp))
            Text(
                text = stringResource(R.string.assistants_empty_body),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.outline,
                textAlign = TextAlign.Center,
            )
        }
    }
}

@Composable
private fun DisconnectDialog(
    name: String,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(text = stringResource(R.string.assistants_disconnect_title, name)) },
        text = { Text(text = stringResource(R.string.assistants_disconnect_message)) },
        confirmButton = {
            TextButton(
                onClick = onConfirm,
                colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.melon.status.bad),
            ) {
                Text(text = stringResource(R.string.assistants_disconnect))
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(text = stringResource(R.string.assistants_disconnect_cancel))
            }
        },
    )
}

@Composable
internal fun SectionCard(content: @Composable () -> Unit) {
    Card(
        shape = CardShape,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.melon.surface.card),
        modifier = Modifier.fillMaxWidth(),
    ) {
        content()
    }
}

@Composable
internal fun RowDivider() {
    HorizontalDivider(
        color = MaterialTheme.melon.surface.line,
        modifier = Modifier.padding(horizontal = 16.dp),
    )
}

@Composable
internal fun RowTitle(
    text: String,
    maxLines: Int = Int.MAX_VALUE,
) {
    Text(
        text = text,
        style = MaterialTheme.typography.titleSmall,
        maxLines = maxLines,
        overflow = TextOverflow.Ellipsis,
    )
}

internal val RowColors
    @Composable get() = ListItemDefaults.colors(containerColor = Color.Transparent)

private val CardShape = RoundedCornerShape(24.dp)
internal val SectionGap = 26.dp

@Preview
@Composable
private fun AssistantsScreenPreview() {
    MelonTheme {
        AssistantsContent(
            state = AssistantsUiState(loading = false),
            onBack = {},
            onIntent = {},
            onCopyAddress = {},
            onOpenSite = {},
            onScan = {},
            bottomInset = 0.dp,
        )
    }
}

@Preview
@Composable
private fun AssistantsScreenConnectedPreview() {
    MelonTheme {
        AssistantsContent(
            state = AssistantsUiState(
                loading = false,
                assistants = listOf(
                    ConnectedAssistant("a", "Claude", 3, LocalDate.of(2026, 10, 1), true, PreviewNow - 2.hours),
                    ConnectedAssistant("b", "ChatGPT", 0, LocalDate.of(2026, 10, 1), true, PreviewNow - 40.minutes),
                    ConnectedAssistant("c", "Google", 0, LocalDate.of(2025, 12, 23), false, null),
                ),
                checkedAt = PreviewNow,
                disconnectingIds = setOf("c"),
                canScan = true,
            ),
            onBack = {},
            onIntent = {},
            onCopyAddress = {},
            onOpenSite = {},
            onScan = {},
            bottomInset = 0.dp,
        )
    }
}

private val PreviewNow = Instant.parse("2026-10-02T13:00:00Z")
