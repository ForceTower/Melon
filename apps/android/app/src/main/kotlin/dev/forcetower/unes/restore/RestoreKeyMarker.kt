package dev.forcetower.unes.restore

import android.content.Context
import dagger.hilt.android.qualifiers.ApplicationContext
import java.io.File
import javax.inject.Inject

// In noBackupFilesDir so a restored device enrolls a restore key of its own.
internal class RestoreKeyMarker @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val file: File
        get() = File(context.noBackupFilesDir, FILE_NAME)

    fun exists(): Boolean = file.exists()

    fun write() {
        file.createNewFile()
    }

    fun delete() {
        file.delete()
    }

    private companion object {
        const val FILE_NAME = "has_synced_restore_credential"
    }
}
