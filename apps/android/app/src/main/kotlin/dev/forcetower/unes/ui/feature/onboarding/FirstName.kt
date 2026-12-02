package dev.forcetower.unes.ui.feature.onboarding

import dev.forcetower.melon.core.session.domain.model.User

internal fun User.firstName(): String = name.trim().split(' ', '\t', '\n').firstOrNull().orEmpty()
