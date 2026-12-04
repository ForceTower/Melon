import ComposableArchitecture
import Foundation

@Reducer
struct MeDocumentFeature {
    @ObservableState
    struct State: Equatable {
        let document: AcademicDocument
        var studentName: String?
        var course: String?
        var score: Double?
        /// Loaded by MeFeature on open.
        var stored: StoredAcademicDocument?
        var stage: Stage
        @Shared(.appStorage(FeatureFlags.documentCaptchaSiteKeyKey)) var captchaSiteKey = ""
        @Shared(.appStorage(FeatureFlags.documentCaptchaBaseURLKey)) var captchaBaseURL = ""

        init(
            document: AcademicDocument,
            studentName: String? = nil,
            course: String? = nil,
            score: Double? = nil,
            stored: StoredAcademicDocument? = nil
        ) {
            self.document = document
            self.studentName = studentName
            self.course = course
            self.score = score
            self.stored = stored
            self.stage = stored == nil ? .intro : .saved
        }

        enum Stage: Equatable {
            case intro
            case saved
            case captcha
            case generating
            case fresh
            /// The date is the badge's: the server copy's generation date when
            /// its fallback answered, or the local save date when nothing did.
            case stale(savedAt: Date)
            case failed(FailureReason)
        }

        enum FailureReason: Equatable, Sendable {
            case connection
            /// The backend answered 404: the portal did not issue this
            /// document for the student (and no stored version exists).
            case unavailable
        }

        var needsCaptcha: Bool { !captchaSiteKey.isEmpty }
    }

    enum Action: Equatable {
        case downloadTapped
        case captchaSolved(token: String)
        case captchaCanceled
        case documentReady(FetchedAcademicDocument)
        case documentFailed(State.FailureReason)
        case closeTapped
    }

    @Dependency(\.documentsRepository) var documentsRepository
    @Dependency(\.localDocuments) var localDocuments
    @Dependency(\.dismiss) var dismiss
    @Dependency(\.analytics) var analytics

    private let log = Log.scoped("MeDocumentFeature")

    var body: some ReducerOf<Self> {
        Reduce { state, action in
            switch action {
            case .downloadTapped:
                if state.needsCaptcha {
                    log.info("document request gated by captcha kind=\(state.document.rawValue)")
                    state.stage = .captcha
                    return .none
                }
                analytics.selectContent(
                    contentType: ContentTypes.document,
                    itemId: state.document.rawValue,
                    properties: ["action": "fetch"]
                )
                state.stage = .generating
                return fetch(state.document, token: nil)

            case let .captchaSolved(token):
                log.info("document captcha solved kind=\(state.document.rawValue)")
                analytics.selectContent(
                    contentType: ContentTypes.document,
                    itemId: state.document.rawValue,
                    properties: ["action": "fetch"]
                )
                state.stage = .generating
                return fetch(state.document, token: token)

            case .captchaCanceled:
                state.stage = state.stored == nil ? .intro : .saved
                return .none

            case let .documentReady(fetched):
                do {
                    state.stored = try localDocuments.save(state.document, fetched.fileURL)
                } catch {
                    log.warn("offline save failed; using the downloaded file directly", error: error)
                    state.stored = StoredAcademicDocument(
                        fileURL: fetched.fileURL,
                        version: state.stored?.version ?? 1,
                        savedAt: fetched.generatedAt
                    )
                }
                state.stage = fetched.isFresh ? .fresh : .stale(savedAt: fetched.generatedAt)
                return .none

            case let .documentFailed(reason):
                if let stored = state.stored {
                    state.stage = .stale(savedAt: stored.savedAt)
                } else {
                    state.stage = .failed(reason)
                }
                return .none

            case .closeTapped:
                return .run { _ in await dismiss() }
            }
        }
    }

    private func fetch(_ document: AcademicDocument, token: String?) -> Effect<Action> {
        .run { send in
            do {
                let fetched = try await documentsRepository.fetch(document, token)
                await send(.documentReady(fetched))
            } catch {
                await send(.documentFailed(failureReason(for: error)))
            }
        }
    }

    private func failureReason(for error: any Error) -> State.FailureReason {
        if case APIError.server(status: 404, _) = error { return .unavailable }
        return .connection
    }
}
