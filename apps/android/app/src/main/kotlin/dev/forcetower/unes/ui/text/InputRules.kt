package dev.forcetower.unes.ui.text

import androidx.compose.foundation.text.input.InputTransformation

internal fun truncateTo(maxLength: Int): InputTransformation =
    InputTransformation {
        if (length > maxLength) replace(maxLength, length, "")
    }

internal fun sanitizeWith(sanitize: (String) -> String): InputTransformation =
    InputTransformation {
        val text = asCharSequence().toString()
        val sanitized = sanitize(text)
        if (sanitized != text) replace(0, length, sanitized)
    }
