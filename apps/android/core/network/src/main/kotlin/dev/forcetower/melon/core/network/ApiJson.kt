package dev.forcetower.melon.core.network

import kotlinx.serialization.json.Json

fun apiJson(): Json =
    Json {
        ignoreUnknownKeys = true
        isLenient = true
        explicitNulls = false
    }
