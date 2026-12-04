package dev.forcetower.unes.ui.feature.materials

import android.icu.text.CompactDecimalFormat
import java.util.Locale

internal object MaterialsFormat {
    fun compactCount(value: Int): String {
        if (value < 1000) return value.toString()
        return CompactDecimalFormat.getInstance(
            Locale.getDefault(),
            CompactDecimalFormat.CompactStyle.SHORT,
        ).format(value)
    }
}
