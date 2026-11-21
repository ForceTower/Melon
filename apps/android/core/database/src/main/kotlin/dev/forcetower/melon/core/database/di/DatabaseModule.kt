package dev.forcetower.melon.core.database.di

import android.content.Context
import androidx.room3.Room
import androidx.room3.RoomDatabase
import androidx.sqlite.driver.bundled.BundledSQLiteDriver
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.core.database.MelonDatabase
import dev.forcetower.melon.core.database.dao.AcademicDao
import dev.forcetower.melon.core.database.dao.CalendarEventDao
import dev.forcetower.melon.core.database.dao.CredentialsDao
import dev.forcetower.melon.core.database.dao.CurriculumDao
import dev.forcetower.melon.core.database.dao.MessageDao
import dev.forcetower.melon.core.database.dao.PendingMutationDao
import dev.forcetower.melon.core.database.dao.PersonalEventDao
import dev.forcetower.melon.core.database.dao.SemesterDao
import dev.forcetower.melon.core.database.dao.SettingsDao
import dev.forcetower.melon.core.database.dao.StudentDao
import dev.forcetower.melon.core.database.dao.SyncStateDao
import dev.forcetower.melon.core.database.dao.UserDao
import dev.forcetower.melon.core.database.dao.UserSettingsDao
import javax.inject.Singleton
import kotlinx.coroutines.Dispatchers

@Module
@InstallIn(SingletonComponent::class)
internal object DatabaseModule {
    @Provides
    @Singleton
    fun database(@ApplicationContext context: Context): MelonDatabase {
        val dbFile = context.getDatabasePath("melon.db")
        dbFile.parentFile?.mkdirs()
        return Room.databaseBuilder<MelonDatabase>(
            context = context,
            name = dbFile.absolutePath,
        )
            .setDriver(BundledSQLiteDriver())
            // AUTOMATIC downgrades low-RAM (Android Go) devices to TRUNCATE, where the
            // reader connection and the sync writer lock each other out (SQLITE_BUSY
            // crashes on Moto E20-class hardware). WAL has no reader/writer contention.
            .setJournalMode(RoomDatabase.JournalMode.WRITE_AHEAD_LOGGING)
            .setQueryCoroutineContext(Dispatchers.IO)
            .fallbackToDestructiveMigration(true)
            .build()
    }

    @Provides fun userDao(database: MelonDatabase): UserDao = database.userDao()
    @Provides fun studentDao(database: MelonDatabase): StudentDao = database.studentDao()
    @Provides fun semesterDao(database: MelonDatabase): SemesterDao = database.semesterDao()
    @Provides fun academicDao(database: MelonDatabase): AcademicDao = database.academicDao()
    @Provides fun calendarEventDao(database: MelonDatabase): CalendarEventDao = database.calendarEventDao()
    @Provides fun messageDao(database: MelonDatabase): MessageDao = database.messageDao()
    @Provides fun settingsDao(database: MelonDatabase): SettingsDao = database.settingsDao()
    @Provides fun userSettingsDao(database: MelonDatabase): UserSettingsDao = database.userSettingsDao()
    @Provides fun credentialsDao(database: MelonDatabase): CredentialsDao = database.credentialsDao()
    @Provides fun syncStateDao(database: MelonDatabase): SyncStateDao = database.syncStateDao()
    @Provides fun pendingMutationDao(database: MelonDatabase): PendingMutationDao = database.pendingMutationDao()
    @Provides fun personalEventDao(database: MelonDatabase): PersonalEventDao = database.personalEventDao()
    @Provides fun curriculumDao(database: MelonDatabase): CurriculumDao = database.curriculumDao()
}
