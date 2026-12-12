package dev.forcetower.unes.wear.ui.format

import java.util.Locale
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.time.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone

internal class WearFormatTest {
    private val ptBr = Locale.forLanguageTag("pt-BR")
    private val bahia = TimeZone.of("America/Bahia")

    @Test
    fun `dates read like the design in pt-BR`() {
        val tuesday = LocalDate(2025, 3, 11)
        assertEquals("Ter, 11 mar", WearFormat.dayKicker(tuesday, ptBr))
        assertEquals("Ter 11", WearFormat.weekdayAndDay(tuesday, ptBr))
        assertEquals("Terça", WearFormat.weekdayName(tuesday, ptBr))
        assertEquals("Sábado", WearFormat.weekdayName(LocalDate(2025, 3, 15), ptBr))
        assertEquals("10 – 15 mar", WearFormat.dateRange(LocalDate(2025, 3, 10), LocalDate(2025, 3, 15), ptBr))
        assertEquals("24 fev – 1 mar", WearFormat.dateRange(LocalDate(2025, 2, 24), LocalDate(2025, 3, 1), ptBr))
    }

    @Test
    fun `grades are truncated, never rounded up`() {
        assertEquals("6,9", WearFormat.grade(6.95, ptBr))
        assertEquals("7,0", WearFormat.grade(7.0, ptBr))
        assertEquals("7.8", WearFormat.grade(7.84, Locale.US))
    }

    @Test
    fun `semester codes gain their dot and odd ones pass through`() {
        assertEquals("2025.1", WearFormat.semesterCode("20251"))
        assertEquals("22.1RUE", WearFormat.semesterCode("22.1RUE"))
    }

    @Test
    fun `clock keeps hours and minutes`() {
        assertEquals("19:00", WearFormat.clock("19:00:00"))
        assertEquals("08:30", WearFormat.clock("08:30"))
    }

    @Test
    fun `a body splits into paragraphs on blank lines`() {
        assertEquals(
            listOf("Pessoal,", "A Lista 4 já está no ambiente virtual.\nEntrega até domingo."),
            WearFormat.paragraphs("Pessoal,\n\n  \nA Lista 4 já está no ambiente virtual.\nEntrega até domingo.\n"),
        )
        assertEquals("Lista 4 disponível", WearFormat.preview("Lista 4\n\n disponível "))
    }

    @Test
    fun `relative time steps from minutes to hours to days`() {
        val now = Instant.parse("2025-03-11T21:22:00Z")
        fun at(iso: String) = RelativeTime.between(Instant.parse(iso), now, bahia)

        assertEquals(RelativeTime.Now, at("2025-03-11T21:21:40Z"))
        assertEquals(RelativeTime.Minutes(27), at("2025-03-11T20:55:00Z"))
        assertEquals(RelativeTime.Hours(2), at("2025-03-11T19:20:00Z"))
        assertEquals(RelativeTime.Yesterday, at("2025-03-10T20:40:00Z"))
        assertEquals(RelativeTime.Days(6), at("2025-03-05T15:00:00Z"))
    }

    @Test
    fun `a message from late last night is yesterday even within a few hours`() {
        val now = Instant.parse("2025-03-11T04:00:00Z")
        assertEquals(RelativeTime.Yesterday, RelativeTime.between(Instant.parse("2025-03-11T02:00:00Z"), now, bahia))
    }

    @Test
    fun `near days count down the future and date the past`() {
        val today = LocalDate(2025, 3, 11)
        assertEquals(NearDay.Today, NearDay.of(today, today))
        assertEquals(NearDay.Tomorrow, NearDay.of(LocalDate(2025, 3, 12), today))
        assertEquals(NearDay.InDays(10), NearDay.of(LocalDate(2025, 3, 21), today))
        assertEquals(NearDay.Yesterday, NearDay.of(LocalDate(2025, 3, 10), today))
        assertEquals(NearDay.On(LocalDate(2025, 2, 18)), NearDay.of(LocalDate(2025, 2, 18), today))
    }

    @Test
    fun `dates and instants that do not parse are dropped`() {
        assertEquals(LocalDate(2025, 3, 11), parseDate("2025-03-11T00:00:00"))
        assertEquals(null, parseDate("11/03/2025"))
        assertEquals(null, parseInstant("yesterday"))
    }
}
