package dev.forcetower.unes.wear

import android.graphics.Bitmap
import androidx.activity.ComponentActivity
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasScrollAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performRotaryScrollInput
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeUp
import androidx.test.platform.app.InstrumentationRegistry
import androidx.wear.compose.material3.AppScaffold
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedDetail
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedItem
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedOrigin
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedSource
import dev.forcetower.melon.feature.overview.domain.model.OverviewActiveSemester
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.unes.wear.theme.WearTheme
import dev.forcetower.unes.wear.ui.components.ClassRowState
import dev.forcetower.unes.wear.ui.components.ClassRowUi
import dev.forcetower.unes.wear.ui.feature.day.DayContent
import dev.forcetower.unes.wear.ui.feature.discipline.DisciplineContent
import dev.forcetower.unes.wear.ui.feature.discipline.DisciplineUi
import dev.forcetower.unes.wear.ui.feature.discipline.GradeUi
import dev.forcetower.unes.wear.ui.feature.discipline.NextClass
import dev.forcetower.unes.wear.ui.feature.impact.IMPACT_LCD_TAG
import dev.forcetower.unes.wear.ui.feature.impact.ImpactContent
import dev.forcetower.unes.wear.ui.feature.impact.ImpactGame
import dev.forcetower.unes.wear.ui.feature.impact.ImpactLevel
import dev.forcetower.unes.wear.ui.feature.impact.ImpactSpawn
import dev.forcetower.unes.wear.ui.feature.message.MessageContent
import dev.forcetower.unes.wear.ui.feature.messages.MessagesContent
import dev.forcetower.unes.wear.ui.feature.messages.MessagesUiState
import dev.forcetower.unes.wear.ui.feature.today.TodayContent
import dev.forcetower.unes.wear.ui.feature.today.TodayUiState
import dev.forcetower.unes.wear.ui.feature.week.WeekContent
import dev.forcetower.unes.wear.ui.feature.week.WeekDayUi
import dev.forcetower.unes.wear.ui.format.NearDay
import dev.forcetower.unes.wear.ui.format.WearFormat
import java.io.File
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlin.time.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import org.junit.Rule
import org.junit.Test

// Each screen is drawn from fixed state, and its frame is kept as evidence.
internal class WearScreensTest {
    @get:Rule
    val compose = createAndroidComposeRule<ComponentActivity>()

    private fun string(
        id: Int,
        vararg args: Any,
    ): String = compose.activity.getString(id, *args)

    @Test
    fun todayShowsTheNextClassTheDayAndTheWayToTheWeek() {
        var openedDiscipline: String? = null
        var openedWeek = false
        var openedImpact = false
        show {
            TodayContent(
                state = todayState(),
                onOpenDiscipline = { openedDiscipline = it },
                onOpenMessages = {},
                onOpenWeek = { openedWeek = true },
                onOpenImpact = { openedImpact = true },
                onOpenAppOnPhone = {},
            )
        }

        compose.onNodeWithText(string(R.string.today_title)).assertIsDisplayed()
        compose.onNodeWithText(string(R.string.hero_in_minutes, 38)).assertIsDisplayed()
        capture("today")

        scrollTo("Banco de Dados").performClick()
        assertEquals("offer-bd", openedDiscipline)

        scrollTo(string(R.string.messages_title)).assertIsDisplayed()
        scrollToEnd()
        capture("today-end")
        compose.onNodeWithText(string(R.string.week_title)).performClick()
        assertEquals(true, openedWeek)

        val rocket = compose.onNodeWithContentDescription(string(R.string.impact_title))
        rocket.performClick()
        assertEquals(false, openedImpact)
        rocket.performTouchInput { longClick() }
        assertEquals(true, openedImpact)
    }

    @Test
    @OptIn(ExperimentalTestApi::class)
    fun impactSteersWithTheCrownOrADragAndFiresOnATap() {
        val game = ImpactGame(best = 120)
        game.tap()
        repeat(70) { game.tick() }
        show { ImpactContent(game = game, onGameEnded = {}, running = false) }

        compose.onNodeWithTag(IMPACT_LCD_TAG).assertIsDisplayed()
        compose.onNodeWithText(string(R.string.impact_stage, 1)).assertIsDisplayed()
        compose.onNodeWithText(string(R.string.impact_bonus_count, 3)).assertIsDisplayed()
        capture("impact")

        val start = game.player.y
        compose.onNodeWithTag(IMPACT_LCD_TAG).performRotaryScrollInput { rotateToScrollVertically(60f) }
        val afterCrown = game.player.y
        assertTrue(afterCrown > start, "crown moved the ship from $start to $afterCrown")

        compose.onRoot().performTouchInput { swipeUp(startY = centerY, endY = centerY - 40f) }
        assertTrue(game.player.y < afterCrown, "drag moved the ship from $afterCrown to ${game.player.y}")

        compose.onRoot().performClick()
        compose.onNodeWithText(string(R.string.impact_bonus_count, 2)).assertIsDisplayed()
    }

    @Test
    fun impactRunsFromItsIntroIntoTheFirstStage() {
        show { ImpactContent(game = ImpactGame(best = 0), onGameEnded = {}) }

        compose.mainClock.advanceTimeBy(1_000)
        capture("impact-intro")
        compose.mainClock.advanceTimeBy(4_000)
        compose.onNodeWithText(string(R.string.impact_stage, 1)).assertIsDisplayed()
    }

    @Test
    fun impactShowsTheScoreWhenTheGameEnds() {
        val oneDrone = ImpactLevel(spawns = listOf(ImpactSpawn(x = 30, y = 20, enemy = 0)))
        val game = ImpactGame(best = 0, levels = listOf(oneDrone))
        game.tap()
        repeat(120) { game.tick() }
        show { ImpactContent(game = game, onGameEnded = {}, running = false) }

        compose.onNodeWithText(string(R.string.impact_game_over)).assertIsDisplayed()
        compose.onNodeWithText(string(R.string.impact_new_record, "00010")).assertIsDisplayed()
        capture("impact-game-over")
    }

    @Test
    fun todayAsksForThePhoneWhileSignedOut() {
        var openedPhone = false
        show {
            TodayContent(
                state = TodayUiState(signedIn = false),
                onOpenDiscipline = {},
                onOpenMessages = {},
                onOpenWeek = {},
                onOpenImpact = {},
                onOpenAppOnPhone = { openedPhone = true },
            )
        }

        compose.onNodeWithText(string(R.string.signed_out_title)).assertIsDisplayed()
        capture("today-signed-out")
        compose.onNodeWithText(string(R.string.signed_out_open_phone)).performClick()
        assertEquals(true, openedPhone)
    }

    @Test
    fun weekListsItsDaysAndOpensOne() {
        var opened: String? = null
        show { WeekContent(days = weekDays(), onOpenDay = { opened = it }) }

        compose.onNodeWithText(string(R.string.week_title)).assertIsDisplayed()
        capture("week")
        val locale = compose.activity.resources.configuration.locales[0]
        scrollTo(WearFormat.weekdayAndDay(LocalDate(2025, 3, 13), locale)).performClick()
        assertEquals("2025-03-13", opened)
    }

    @Test
    fun dayListsItsClasses() {
        show {
            DayContent(
                date = LocalDate(2025, 3, 13),
                isToday = false,
                rows = listOf(
                    ClassRowUi(
                        "a1",
                        "offer-ed2",
                        "EXA806",
                        "Estrutura de Dados II",
                        "10:00",
                        "Lab 3",
                        ClassRowState.Later,
                    ),
                    ClassRowUi("a2", "offer-calc", "EXA854", "Cálculo III", "19:00", "PA 204", ClassRowState.Later),
                ),
                onOpenDiscipline = {},
            )
        }

        compose.onNodeWithText("Cálculo III").assertIsDisplayed()
        capture("day")
    }

    @Test
    fun disciplineShowsTheAverageTheGradesAndTheAbsences() {
        var openedOnPhone = false
        show { DisciplineContent(discipline = discipline(), onOpenOnPhone = { openedOnPhone = true }) }

        compose.onNodeWithText("Cálculo III").assertIsDisplayed()
        capture("discipline")
        scrollTo(string(R.string.discipline_absences)).assertIsDisplayed()
        scrollToEnd()
        capture("discipline-end")
        compose.onNodeWithText(string(R.string.open_on_phone)).performClick()
        assertEquals(true, openedOnPhone)
    }

    @Test
    fun messagesTellUnreadFromReadAndMarkThemAll() {
        var opened: String? = null
        var markedAll = false
        show {
            MessagesContent(
                state = messagesState(),
                onOpenMessage = { opened = it },
                onMarkAllRead = { markedAll = true },
            )
        }

        compose.onNodeWithText("Coordenação do curso").assertIsDisplayed()
        capture("messages")
        compose.onNodeWithText("Coordenação do curso").performClick()
        assertEquals("m1", opened)
        scrollToEnd()
        capture("messages-end")
        compose.onNodeWithText(string(R.string.messages_mark_all_read)).performClick()
        assertEquals(true, markedAll)
    }

    @Test
    fun messageShowsItsBodyAndSaves() {
        var toggled = false
        show {
            MessageContent(
                message = messageDetail(),
                today = LocalDate(2025, 3, 11),
                timeZone = TimeZone.of("America/Bahia"),
                onToggleStar = { toggled = true },
                onOpenOnPhone = {},
            )
        }

        compose.onNodeWithText("Coordenação do curso").assertIsDisplayed()
        capture("message")
        scrollTo(string(R.string.message_save)).performClick()
        assertEquals(true, toggled)
        scrollToEnd()
        capture("message-end")
    }

    private fun show(content: @Composable () -> Unit) {
        compose.setContent {
            WearTheme {
                AppScaffold { content() }
            }
        }
    }

    // The lists are lazy: a row below the fold only exists once the list has scrolled to it.
    private fun scrollTo(text: String): SemanticsNodeInteraction {
        compose.onNode(hasScrollAction()).performScrollToNode(hasText(text))
        return compose.onNodeWithText(text)
    }

    // The edge button only grows to full size once the list rests at its end.
    private fun scrollToEnd() {
        compose.onNode(hasScrollAction()).performTouchInput { repeat(4) { swipeUp() } }
    }

    private fun capture(name: String) {
        compose.waitForIdle()
        // Gradle pulls this directory off the device before it uninstalls the app.
        val evidence = InstrumentationRegistry.getArguments().getString("additionalTestOutputDir")?.let(::File)
            ?: compose.activity.getExternalFilesDir(null)
        val folder = File(evidence, "screens").apply { mkdirs() }
        File(folder, "$name.png").outputStream().use { output ->
            compose.onRoot().captureToImage().asAndroidBitmap().compress(Bitmap.CompressFormat.PNG, 100, output)
        }
    }

    private fun todayState() =
        TodayUiState(
            signedIn = true,
            today = LocalDate(2025, 3, 11),
            semester = OverviewActiveSemester(code = "20251", startDate = "2024-11-04", endDate = "2025-04-03"),
            semesterLoaded = true,
            nowClass = OverviewNowClass(
                offerId = "offer-calc",
                code = "EXA854",
                title = "Cálculo III",
                teacherName = "Helena Braga",
                roomLocation = "PA 204",
                startTime = "19:00",
                endTime = "20:40",
                startsInMinutes = 38,
                topic = null,
                isHappeningNow = false,
            ),
            timeline = listOf(
                todayItem("ed2", "EXA806", "Estrutura de Dados II", "10:00", "Lab 3", OverviewClassState.DONE),
                todayItem("bd", "EXA818", "Banco de Dados", "14:00", "PA 108", OverviewClassState.DONE),
                todayItem("calc", "EXA854", "Cálculo III · turma", "19:00", "PA 204", OverviewClassState.NEXT),
                todayItem("es2", "EXA870", "Engenharia de Software II", "21:00", "PA 210", OverviewClassState.LATER),
            ),
            unreadCount = 3,
        )

    private fun todayItem(
        id: String,
        code: String,
        title: String,
        startTime: String,
        room: String,
        state: OverviewClassState,
    ) = OverviewTodayItem(
        classId = id,
        offerId = "offer-$id",
        code = code,
        title = title,
        startTime = startTime,
        endTime = null,
        roomLocation = room,
        topic = null,
        state = state,
    )

    private fun weekDays() =
        listOf(
            weekDay(10, listOf("EXA857", "EXA421")),
            weekDay(11, listOf("EXA806", "EXA818", "EXA854", "EXA870"), isToday = true),
            weekDay(12, listOf("EXA857", "EXA818", "EXA421")),
            weekDay(13, listOf("EXA806", "EXA854", "EXA870")),
            weekDay(14, listOf("EXA818", "EXA870")),
            weekDay(15, emptyList()),
        )

    private fun weekDay(
        day: Int,
        classCodes: List<String>,
        isToday: Boolean = false,
    ) = WeekDayUi(
        dateIso = "2025-03-$day",
        date = LocalDate(2025, 3, day),
        isToday = isToday,
        classCodes = classCodes,
        firstStart = "08:00".takeIf { classCodes.isNotEmpty() },
        lastEnd = "20:40".takeIf { classCodes.isNotEmpty() },
    )

    private fun discipline() =
        DisciplineUi(
            code = "EXA854",
            name = "Cálculo III",
            teacherName = "Helena Braga",
            nextClass = NextClass(
                date = LocalDate(2025, 3, 11),
                isToday = true,
                startTime = "19:00",
                location = "Módulo 2 · PA 204",
            ),
            partialAverage = 7.8,
            releasedCount = 2,
            grades = listOf(
                GradeUi("g1", "P1", "Prova 1", NearDay.On(LocalDate(2025, 2, 18)), 7.5),
                GradeUi("g2", "L", "Listas", null, 8.0),
                GradeUi("g3", "P2", "Prova 2", NearDay.InDays(10), null),
            ),
            missedHours = 2,
            allowedMissedHours = 15,
        )

    private fun messagesState() =
        MessagesUiState(
            items = listOf(
                message(
                    "m1",
                    MessageFeedOrigin.CAMPUS,
                    "Coordenação do curso",
                    "Prazo de rematrícula até sexta-feira.",
                    "2025-03-11T19:20:00Z",
                    unread = true,
                ),
                message(
                    "m2",
                    MessageFeedOrigin.DISCIPLINE,
                    "Helena Braga",
                    "Lista 4 disponível no ambiente virtual. Entrega até domingo.",
                    "2025-03-10T20:40:00Z",
                    unread = true,
                ),
                message(
                    "m3",
                    MessageFeedOrigin.SECRETARIAT,
                    "Mônica Batista Leite",
                    "Reunião do colegiado remarcada para quinta, 13/03, às 14h.",
                    "2025-03-09T21:00:00Z",
                    unread = false,
                ),
                message(
                    "m4",
                    MessageFeedOrigin.APP,
                    "UNES",
                    "Novidade: o UNES agora também está no seu relógio.",
                    "2025-03-05T15:00:00Z",
                    unread = false,
                ),
            ),
            loaded = true,
            unreadCount = 2,
            now = Instant.parse("2025-03-11T21:22:00Z"),
            timeZone = TimeZone.of("America/Bahia"),
        )

    private fun message(
        id: String,
        origin: MessageFeedOrigin,
        sender: String,
        content: String,
        timestamp: String,
        unread: Boolean,
    ) = MessageFeedItem(
        id = id,
        source = if (origin == MessageFeedOrigin.APP) MessageFeedSource.APP else MessageFeedSource.UPSTREAM,
        origin = origin,
        disciplineCode = null,
        disciplineName = null,
        subject = null,
        content = content,
        senderName = sender,
        senderType = null,
        authorName = null,
        timestamp = timestamp,
        isUnread = unread,
        isStarred = false,
        attachmentCount = 0,
        imageCount = 0,
    )

    private fun messageDetail() =
        MessageFeedDetail(
            id = "m1",
            source = MessageFeedSource.UPSTREAM,
            origin = MessageFeedOrigin.CAMPUS,
            disciplineCode = null,
            disciplineName = null,
            subject = null,
            content = "O prazo de rematrícula para 2025.2 termina nesta sexta-feira, 14/03.\n\n" +
                "As vagas remanescentes por componente estão no portal do discente.",
            senderName = "Coordenação do curso",
            senderType = null,
            authorName = null,
            timestamp = "2025-03-11T19:20:00Z",
            isUnread = false,
            isStarred = false,
            attachments = emptyList(),
        )
}
