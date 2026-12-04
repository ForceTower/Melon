package dev.forcetower.unes.ui.feature.calendar

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.CheckBox
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import dev.forcetower.unes.designsystem.theme.melon

// Pessoal takes `palette.green`; the dc olive has no token and reads as the
// same "not academic" green.
@Composable
@ReadOnlyComposable
internal fun CalendarCategory.color(): Color =
    when (this) {
        CalendarCategory.Holiday -> MaterialTheme.melon.status.warn
        CalendarCategory.Exam -> MaterialTheme.melon.palette.violet
        CalendarCategory.Deadline -> MaterialTheme.melon.status.bad
        CalendarCategory.Task -> MaterialTheme.melon.palette.magenta
        CalendarCategory.Study -> MaterialTheme.melon.palette.teal
        CalendarCategory.Life -> MaterialTheme.melon.palette.green
    }

internal fun CalendarCategory.icon(): ImageVector =
    when (this) {
        CalendarCategory.Holiday -> Icons.Filled.WbSunny
        CalendarCategory.Exam -> Icons.Filled.Description
        CalendarCategory.Deadline -> Icons.Filled.Schedule
        CalendarCategory.Task -> Icons.Filled.CheckBox
        CalendarCategory.Study -> Icons.AutoMirrored.Filled.MenuBook
        CalendarCategory.Life -> Icons.Filled.Star
    }
