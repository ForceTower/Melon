package dev.forcetower.unes.ui.feature.connected

import androidx.navigation3.runtime.NavKey
import dev.forcetower.unes.ui.feature.commute.CommuteFollowSeed
import kotlinx.serialization.Serializable

internal sealed interface ConnectedRoute : NavKey {
    @Serializable data object Overview : ConnectedRoute
    @Serializable data object Schedule : ConnectedRoute
    @Serializable data object Classes : ConnectedRoute

    // `offerId` is the only identifier needed to scope the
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
    @Serializable data object Settings : ConnectedRoute
    @Serializable data object Passkeys : ConnectedRoute
    @Serializable data object Calendar : ConnectedRoute

    // A non-null `offerId` pre-selects that discipline and seeds the rows from
    // its released grades.
    @Serializable data class FinalCountdown(
        val offerId: String? = null,
    ) : ConnectedRoute
    @Serializable data object Licenses : ConnectedRoute
    @Serializable data object Assistants : ConnectedRoute
    @Serializable data class ConnectRequest(
        val code: String,
    ) : ConnectedRoute

    // Detail routes carry the aggregate id plus an optional seed name so the
    // top bar has a title while the fetch is in flight; `Explore` carries a
    // `ParadoxoExploreKind` name (rankings ride on the overview held by the
    // shared ViewModel).
    @Serializable data object Paradoxo : ConnectedRoute

    // No payloads: every screen reads the shared activity-scoped
    // `CampusEventViewModel`, and the activity detail carries only the id it renders.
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

    // Both read the shared activity-scoped `CourseProgressViewModel`, which
    // observes the mirror, so neither carries a payload.
    @Serializable data object CourseProgress : ConnectedRoute
    @Serializable data object CurriculumFlow : ConnectedRoute
    @Serializable data object Materials : ConnectedRoute

    // `disciplineId` is the id served by `api/materials/overview` (the mirror's
    // discipline id, NOT the offerId), so any surface that knows a discipline —
    // hub, discipline detail, schedule quick actions — can push this directly.
    // `code`/`name` are optional seeds that let the header render before the
    // fetch resolves.
    @Serializable data class MaterialsDiscipline(
        val disciplineId: String,
        val code: String? = null,
        val name: String? = null,
    ) : ConnectedRoute

    // The full payload is handed off in-memory through the shared
    // `MaterialsDetailViewModel.Seed`; the id re-hydrates it via
    // `api/materials/material` after process death or a deeplink entry.
    @Serializable data class MaterialsDetail(
        val materialId: String,
    ) : ConnectedRoute
    @Serializable data object MaterialsSaved : ConnectedRoute

    // `LibraryResults` carries only the primary term for restoration (the full
    // term/facet set is handed off in-memory through the shared activity-scoped
    // `LibraryViewModel`); `LibraryWork` carries the work id plus an optional
    // seed title so the header renders before the shared ViewModel hands the
    // full record over.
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

    // The intermediate steps (offers → discipline → timetable → review) are
    // sibling pushes sharing the activity-scoped `EnrollmentViewModel` session,
    // and `EnrollmentSuccess` replaces them once the proposal is accepted so
    // back lands on the refreshed status hub.
    @Serializable data object Enrollment : ConnectedRoute
    @Serializable data object EnrollmentOffers : ConnectedRoute
    @Serializable data class EnrollmentDiscipline(
        val id: Long,
    ) : ConnectedRoute
    @Serializable data object EnrollmentTimetable : ConnectedRoute
    @Serializable data object EnrollmentReview : ConnectedRoute
    @Serializable data object EnrollmentSuccess : ConnectedRoute

    // `direction` is a `TransitDirection` wire value, null letting the time of
    // day pick the leg. `CommuteFollow` carries the ids that re-fetch one
    // departure; the arrival the board showed is handed off in-memory through
    // the shared ViewModel so the screen opens with a number. The setup steps
    // share `CommuteSetupViewModel`'s draft and carry no payload.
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

// Saving or removing the plan strips these so the board (or the tab root) sits
// directly above where it opened.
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
