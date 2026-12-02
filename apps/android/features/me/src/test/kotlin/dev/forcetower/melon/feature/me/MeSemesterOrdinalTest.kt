package dev.forcetower.melon.feature.me

import androidx.room3.Room
import androidx.sqlite.driver.bundled.BundledSQLiteDriver
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.database.MelonDatabase
import dev.forcetower.melon.core.database.entity.ClassEntity
import dev.forcetower.melon.core.database.entity.DisciplineEntity
import dev.forcetower.melon.core.database.entity.DisciplineOfferEntity
import dev.forcetower.melon.core.database.entity.SemesterEntity
import dev.forcetower.melon.core.database.entity.StudentClassEntity
import dev.forcetower.melon.feature.me.domain.usecase.ObserveMeProfileUseCase
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.TimeZone

internal class MeSemesterOrdinalTest {

    @Test
    fun anExtraTermDoesNotCountAsASemester() =
        ordinalTest(today = "2026-11-27T12:00:00Z") { ordinal ->
            assertEquals(4, ordinal)
        }

    @Test
    fun anActiveExtraTermKeepsTheSemesterItExtends() =
        ordinalTest(today = "2026-01-20T12:00:00Z") { ordinal ->
            assertEquals(2, ordinal)
        }

    private fun ordinalTest(
        today: String,
        assertion: (Int?) -> Unit,
    ) = runBlocking {
        val database = Room.inMemoryDatabaseBuilder<MelonDatabase>()
            .setDriver(BundledSQLiteDriver())
            .setQueryCoroutineContext(Dispatchers.IO)
            .build()
        try {
            database.enrollIn(HISTORY)
            val clock = object : Clock {
                override fun now() = Instant.parse(today)
            }
            val observeProfile = ObserveMeProfileUseCase(
                clock = AppClock(clock, TimeZone.UTC),
                userDao = database.userDao(),
                studentDao = database.studentDao(),
                semesterDao = database.semesterDao(),
                academicDao = database.academicDao(),
                credentialsDao = database.credentialsDao(),
            )
            assertion(observeProfile().first().semesterOrdinal)
        } finally {
            database.close()
        }
    }

    private suspend fun MelonDatabase.enrollIn(semesters: List<SemesterEntity>) {
        semesterDao().upsertAll(semesters)
        val academic = academicDao()
        academic.upsertDisciplines(
            listOf(
                DisciplineEntity(
                    id = "discipline",
                    code = "EXA0000",
                    platformId = null,
                    name = "Disciplina Sintética",
                    hours = 60,
                    department = null,
                    program = null,
                ),
            ),
        )
        academic.upsertDisciplineOffers(
            semesters.mapIndexed { index, semester ->
                DisciplineOfferEntity(
                    id = "offer-${semester.id}",
                    disciplineId = "discipline",
                    semesterId = semester.id,
                    platformId = index.toLong(),
                    hours = 60,
                    program = null,
                )
            },
        )
        academic.upsertClasses(
            semesters.mapIndexed { index, semester ->
                ClassEntity(
                    id = "class-${semester.id}",
                    offerId = "offer-${semester.id}",
                    platformId = index.toLong(),
                    groupName = "T01",
                    type = "T",
                    hours = 60,
                    program = null,
                )
            },
        )
        academic.upsertStudentClasses(
            semesters.map { semester ->
                StudentClassEntity(
                    id = "student-class-${semester.id}",
                    classId = "class-${semester.id}",
                    finalGrade = null,
                    missedClasses = null,
                    resultDescription = null,
                    approved = null,
                    underRevision = false,
                    wentToFinals = false,
                    resultSyncedAt = null,
                )
            },
        )
    }

    private companion object {
        val HISTORY = listOf(
            semester(code = "20251", description = "20251", start = "2025-02-10", end = "2025-07-12"),
            semester(code = "20252", description = "20252", start = "2025-07-18", end = "2025-12-10"),
            semester(code = "20252E", description = "20252 - Extra", start = "2026-01-05", end = "2026-02-03"),
            semester(code = "20261", description = "20261", start = "2026-02-18", end = "2026-07-08"),
            semester(code = "20262", description = "20262", start = "2026-07-29", end = "2026-12-10"),
        )

        fun semester(
            code: String,
            description: String,
            start: String,
            end: String,
        ) = SemesterEntity(
            id = "semester-$code",
            platformId = code.filter(Char::isDigit).toLong(),
            code = code,
            description = description,
            startDate = start,
            endDate = end,
            track = null,
        )
    }
}
