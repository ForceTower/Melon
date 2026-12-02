package dev.forcetower.unes.ui.feature.connected

import androidx.navigation3.runtime.NavKey
import dev.forcetower.unes.ui.feature.commute.CommuteFollowSeed
import kotlinx.serialization.Serializable

// Inner-Connected navigation routes. Each tab has a root route that's the
// stack floor; non-root routes (e.g. `MessageDetail`) are pushed onto
// whichever tab is active when the user opens them. Mirrors the per-tab
// `NavigationStack` pattern in `ConnectedView.swift` on iOS — switching
// tabs preserves each tab's depth, system back pops within a tab.
internal sealed interface ConnectedRoute : NavKey {
    @Serializable data object Overview : ConnectedRoute
    @Serializable data object Schedule : ConnectedRoute
    @Serializable data object Classes : ConnectedRoute

    // Detail screen pushed onto the Classes stack when a discipline card is
    // tapped. `offerId` is the only identifier needed to scope the
    // `ObserveDisciplineDetailUseCase` flow; the seed Discipline is handed
    // off in-memory through `DisciplinesListViewModel.openSeed`.
    @Serializable data class DisciplineDetail(
        val offerId: String,
    ) : ConnectedRoute
    @Serializable data object MessagesList : ConnectedRoute
    @Serializable data class MessageDetail(
        val id: String,
    ) : ConnectedRoute
    @Serializable data object Me : ConnectedRoute

    // Pushed onto the Me stack when the "Configurações" row is tapped — the
    // editorial settings hub (credential vault + spoiler picker + per-row
    // notification toggles). Mirrors iOS `SettingsView`.
    @Serializable data object Settings : ConnectedRoute

    // Pushed onto the Me stack from the Configurações credential vault — the
    // passkeys manager (list + create through CredentialManager + rename/
    // revoke). Mirrors iOS `PasskeysView`.
    @Serializable data object Passkeys : ConnectedRoute

    // Pushed onto the active tab when the "Calendário" shortcut is tapped on
    // the Me hub. No payload — the screen drives off the calendar events flow.
    @Serializable data object Calendar : ConnectedRoute

    // Pushed onto the active tab when the "Final Countdown" shortcut is tapped
    // on the Me hub (modo livre) or from a discipline context. A non-null
    // `offerId` pre-selects that discipline and seeds the rows from its
    // released grades.
    @Serializable data class FinalCountdown(
        val offerId: String? = null,
    ) : ConnectedRoute

    // Pushed onto the Me stack when the "Licenças open source" row is tapped.
    // Reads the bundled `artifacts.json` Licensee emits at build time.
    @Serializable data object Licenses : ConnectedRoute

    // Paradoxo — the grade-statistics explorer, pushed from the Me shortcut
    // grid. Detail routes carry the aggregate id plus an optional seed name
    // so the top bar has a title while the fetch is in flight; `Explore`
    // carries a `ParadoxoExploreKind` name (rankings ride on the overview
    // held by the shared ViewModel).
    @Serializable data object Paradoxo : ConnectedRoute

    // Campus event (SIECOMP-style weeks) — the hub is pushed from the Hoje
    // entrance card; the detail routes are pushed from the hub. No payloads:
    // every screen reads the shared activity-scoped `CampusEventViewModel`,
    // and the activity detail carries only the id it renders.
    @Serializable data object CampusEvent : ConnectedRoute
    @Serializable data class CampusEventActivity(
        val id: String,
    ) : ConnectedRoute
    @Serializable data object CampusEventSpeakers : ConnectedRoute
    @Serializable data object CampusEventWorkshops : ConnectedRoute
    @Serializable data object CampusEventVenues : ConnectedRoute
    @Serializable data object CampusEventOrganizations : ConnectedRoute
    @Serializable data class ParadoxoDiscipline(
        val id: String,
        val name: String? = null,
    ) : ConnectedRoute
    @Serializable data class ParadoxoTeacher(
        val id: String,
        val name: String? = null,
    ) : ConnectedRoute
    @Serializable data class ParadoxoExplore(
        val kind: String,
    ) : ConnectedRoute

    // Progresso do curso — pushed from the "Progresso" shortcut on the Me hub
    // (remote-config gated behind `enable_course_progress`). `CurriculumFlow`
    // is the fluxograma, pushed from the grade card on the progress screen;
    // both read the shared activity-scoped `CourseProgressViewModel`, which
    // observes the mirror, so neither carries a payload.
    @Serializable data object CourseProgress : ConnectedRoute
    @Serializable data object CurriculumFlow : ConnectedRoute

    // Materiais hub — pushed from the "Materiais" shortcut on the Me hub
    // (remote-config gated behind `enable_materials`).
    @Serializable data object Materials : ConnectedRoute

    // One discipline's materials shelf. `disciplineId` is the id served by
    // `api/materials/overview` (the mirror's discipline id, NOT the offerId),
    // so any surface that knows a discipline — hub, discipline detail,
    // schedule quick actions — can push this directly. `code`/`name` are
    // optional seeds that let the header render before the fetch resolves.
    @Serializable data class MaterialsDiscipline(
        val disciplineId: String,
        val code: String? = null,
        val name: String? = null,
    ) : ConnectedRoute

    // Material detail (or the moderation-status variant for own uploads).
    // The full payload is handed off in-memory through the shared
    // `MaterialsDetailViewModel.Seed`; the id re-hydrates it via
    // `api/materials/material` after process death or a deeplink entry.
    @Serializable data class MaterialsDetail(
        val materialId: String,
    ) : ConnectedRoute

    // "Salvos" — the server-side bookmark shelf, from the hub hero counter.
    @Serializable data object MaterialsSaved : ConnectedRoute

    // Biblioteca — the Pergamum catalogue search, pushed from the "Biblioteca"
    // shortcut on the Me hub (remote-config gated behind `enable_library`).
    // `Library` is the search entry; `LibraryResults` carries only the primary
    // term for restoration (the full term/facet set is handed off in-memory
    // through the shared activity-scoped `LibraryViewModel`); `LibraryWork`
    // carries the work id plus an optional seed title so the header renders
    // before the shared ViewModel hands the full record over.
    @Serializable data object Library : ConnectedRoute
    @Serializable data class LibraryResults(
        val query: String,
        val scope: String? = null,
        val sessionId: Int = 0,
    ) : ConnectedRoute
    @Serializable data class LibraryWork(
        val workId: String,
        val title: String? = null,
    ) : ConnectedRoute

    // Matrícula — the enrollment flow, pushed from the Me shortcut grid.
    // `Enrollment` is the status hub; the intermediate steps (offers →
    // discipline → timetable → review) are sibling pushes sharing the
    // activity-scoped `EnrollmentViewModel` session, and `EnrollmentSuccess`
    // replaces the intermediate steps once the proposal is accepted so back
    // lands on the refreshed status hub.
    @Serializable data object Enrollment : ConnectedRoute
    @Serializable data object EnrollmentOffers : ConnectedRoute
    @Serializable data class EnrollmentDiscipline(
        val id: Long,
    ) : ConnectedRoute
    @Serializable data object EnrollmentTimetable : ConnectedRoute
    @Serializable data object EnrollmentReview : ConnectedRoute
    @Serializable data object EnrollmentSuccess : ConnectedRoute

    // Meu trajeto — pushed on whichever tab opened it (the Hoje hero line or
    // the Eu shortcut), like iOS `CommutePath`. `Commute` is the board
    // ("Meu ponto" / "Saindo da UEFS"); `direction` is a `TransitDirection`
    // wire value, null letting the time of day pick the leg. `CommuteFollow`
    // carries the ids that re-fetch one departure; the arrival the board
    // showed is handed off in-memory through the shared ViewModel so the
    // screen opens with a number. The setup steps share
    // `CommuteSetupViewModel`'s draft and carry no payload.
    @Serializable data class Commute(
        val direction: String? = null,
    ) : ConnectedRoute
    @Serializable data class CommuteFollow(
        val lineNumber: String,
        val direction: String,
        val stopId: String,
        val arrivalId: String,
        val vehicleId: String? = null,
    ) : ConnectedRoute
    @Serializable data object CommuteSetupDirection : ConnectedRoute
    @Serializable data object CommuteSetupStop : ConnectedRoute
    @Serializable data class CommuteSetupLines(
        val direction: String,
    ) : ConnectedRoute
}

// Every screen of the Meu trajeto flow; saving or removing the plan strips
// them so the board (or the tab root) sits directly above where it opened.
internal val NavKey.isCommuteRoute: Boolean
    get() = this is ConnectedRoute.Commute ||
        this is ConnectedRoute.CommuteFollow ||
        this is ConnectedRoute.CommuteSetupDirection ||
        this is ConnectedRoute.CommuteSetupStop ||
        this is ConnectedRoute.CommuteSetupLines

internal fun CommuteFollowSeed.route(): ConnectedRoute.CommuteFollow =
    ConnectedRoute.CommuteFollow(
        lineNumber = arrival.lineNumber,
        direction = direction.wire,
        stopId = stopId,
        arrivalId = arrival.id,
        vehicleId = arrival.vehicleId,
    )

internal fun ConnectedTab.rootRoute(): ConnectedRoute =
    when (this) {
        ConnectedTab.Overview -> ConnectedRoute.Overview
        ConnectedTab.Schedule -> ConnectedRoute.Schedule
        ConnectedTab.Classes -> ConnectedRoute.Classes
        ConnectedTab.Messages -> ConnectedRoute.MessagesList
        ConnectedTab.Me -> ConnectedRoute.Me
    }
