package dev.forcetower.melon.core.database.entity

import androidx.room3.Entity
import androidx.room3.PrimaryKey

// Login writes {id, name, imageUrl}; sync/profile tops up `email` and
// `alternateName`, so both stay null until the first profile sync.
//
// `name` stays the upstream registry name that documents keep using. Display
// rule everywhere: alternateName ?: name.
@Entity(tableName = "User")
data class UserEntity(
    @PrimaryKey val id: String,
    val name: String,
    val imageUrl: String?,
    val email: String? = null,
    val alternateName: String? = null,
)
