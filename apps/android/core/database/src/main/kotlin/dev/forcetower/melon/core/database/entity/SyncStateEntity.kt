package dev.forcetower.melon.core.database.entity

import androidx.room3.Entity
import androidx.room3.PrimaryKey

// Separate from Settings so a "reset sync" action can nuke just this table.
@Entity(tableName = "SyncState")
data class SyncStateEntity(
    @PrimaryKey val key: String,
    val value: String,
)
