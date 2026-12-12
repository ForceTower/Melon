package dev.forcetower.unes.wear.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.ui.res.stringResource
import androidx.wear.compose.material3.ConfirmationDialogDefaults
import androidx.wear.compose.material3.FailureConfirmationDialog
import androidx.wear.compose.material3.OpenOnPhoneDialog
import androidx.wear.compose.material3.OpenOnPhoneDialogDefaults
import androidx.wear.compose.material3.confirmationDialogCurvedText
import androidx.wear.compose.material3.openOnPhoneDialogCurvedText
import dev.forcetower.unes.wear.R

internal enum class PhoneHandoff { Opened, Failed }

@Composable
internal fun PhoneHandoffDialog(
    handoff: PhoneHandoff?,
    onDismiss: () -> Unit,
) {
    val openedText = stringResource(R.string.open_on_phone_opened)
    val openedStyle = OpenOnPhoneDialogDefaults.curvedTextStyle
    OpenOnPhoneDialog(
        visible = handoff == PhoneHandoff.Opened,
        onDismissRequest = onDismiss,
        curvedText = { openOnPhoneDialogCurvedText(text = openedText, style = openedStyle) },
    )
    val failedText = stringResource(R.string.open_on_phone_failed)
    val failedStyle = ConfirmationDialogDefaults.curvedTextStyle
    FailureConfirmationDialog(
        visible = handoff == PhoneHandoff.Failed,
        onDismissRequest = onDismiss,
        curvedText = { confirmationDialogCurvedText(text = failedText, style = failedStyle) },
    )
}
