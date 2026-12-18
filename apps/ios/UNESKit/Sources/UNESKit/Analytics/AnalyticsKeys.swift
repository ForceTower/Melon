// With only a couple of generic events, the analysis lives in these property
// *values* — a typo here would silently split a funnel. Keep the known values
// as constants rather than inline strings at call sites. These mirror the
// Android contract in `apps/android/core/analytics/.../AnalyticsKeys.kt`
// verbatim so the two platforms never drift; add new values there first.

enum Screens {
    static let welcome = "welcome"
    static let intro = "intro"
    static let login = "login"
    static let sync = "sync"
    static let ready = "ready"
    static let folioRunner = "folio_runner"

    static let overview = "overview"
    static let disciplines = "disciplines"
    static let schedule = "schedule"
    static let messages = "messages"
    static let me = "me"

    static let disciplineDetail = "discipline_detail"
    static let messageDetail = "message_detail"
    static let settings = "settings"
    static let passkeys = "passkeys"
    static let assistants = "assistants"
    static let connectRequest = "connect_request"
    static let calendar = "calendar"
    static let finalCountdown = "final_countdown"
    static let licenses = "licenses"
    static let sessionExpired = "session_expired"
    static let reauth = "reauth"

    static let materials = "materials"
    static let materialsDiscipline = "materials_discipline"
    static let materialsDetail = "materials_detail"
    static let materialsSaved = "materials_saved"

    static let library = "library"
    static let libraryResults = "library_results"
    static let libraryWork = "library_work"

    static let retrospective = "retrospective"
    static let paradoxo = "paradoxo"
    static let paradoxoDiscipline = "paradoxo_discipline"
    static let paradoxoTeacher = "paradoxo_teacher"
    static let paradoxoExplore = "paradoxo_explore"

    static let courseProgress = "course_progress"
    static let curriculumFlow = "curriculum_flow"

    static let enrollment = "enrollment"
    static let enrollmentOffers = "enrollment_offers"
    static let enrollmentDiscipline = "enrollment_discipline"
    static let enrollmentTimetable = "enrollment_timetable"
    static let enrollmentReview = "enrollment_review"
    static let enrollmentSuccess = "enrollment_success"

    static let campusEvent = "campus_event"
    static let campusEventActivity = "campus_event_activity"
    static let campusEventSpeakers = "campus_event_speakers"
    static let campusEventWorkshops = "campus_event_workshops"
    static let campusEventVenues = "campus_event_venues"
    static let campusEventOrganizations = "campus_event_organizations"
}

enum ContentTypes {
    static let hub = "hub"
    static let cta = "cta"
    static let tile = "tile"
    static let shortcut = "shortcut"

    static let discipline = "discipline"
    static let semester = "semester"
    static let scheduleDay = "schedule_day"
    static let calendarEvent = "calendar_event"
    static let message = "message"
    static let activity = "activity"

    static let material = "material"
    static let libraryWork = "library_work"
    static let paradoxoEntity = "paradoxo_entity"
    static let paradoxoExplore = "paradoxo_explore"
    static let offer = "offer"
    static let enrollment = "enrollment"

    static let document = "document"
    static let setting = "setting"
    static let passkey = "passkey"
    static let curriculumVersion = "curriculum_version"

    /// Store review sheet requested; `item_id` is the trigger tag. Android
    /// only today — mirrored so the shared tag contract stays whole.
    static let reviewPrompt = "review_prompt"
}
