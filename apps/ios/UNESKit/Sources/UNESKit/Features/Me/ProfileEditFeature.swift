import ComposableArchitecture
import Foundation

/// Nothing is written locally — a successful save re-pulls
/// `api/sync/profile` through the parent, so state picks up whatever the
/// server normalized.
@Reducer
struct ProfileEditFeature {
    enum PhotoAction: Equatable, Sendable {
        case keep, remove, replace
    }

    /// The design caps the field at 24 chars (the API allows 60) —
    /// enforced on the binding so paste can't sneak past it.
    static let nameMaxLength = 24

    @ObservableState
    struct State: Equatable {
        let portalName: String
        /// "" for none.
        let savedAlternateName: String
        let serverImageUrl: String?
        /// Empty means "portal name in charge".
        var draftName: String
        var photoAction: PhotoAction = .keep
        /// Staged for upload while `photoAction == .replace`.
        var draftPhoto: Data?
        var isSaving = false
        var saveFailed = false
        var isSourceDialogPresented = false
        var isCameraPresented = false
        var isLibraryPresented = false
        var cropSource: Data?

        init(profile: Profile) {
            portalName = profile.name
            savedAlternateName = profile.alternateName ?? ""
            serverImageUrl = profile.imageUrl
            draftName = profile.alternateName ?? ""
        }

        var hasPhoto: Bool {
            switch photoAction {
            case .replace: true
            case .remove: false
            case .keep: serverImageUrl != nil
            }
        }

        var visibleServerImageUrl: String? {
            photoAction == .keep ? serverImageUrl : nil
        }

        var trimmedDraftName: String {
            draftName.trimmingCharacters(in: .whitespacesAndNewlines)
        }

        var previewName: String {
            trimmedDraftName.isEmpty ? portalName : trimmedDraftName
        }
    }

    enum Action: BindableAction, Equatable {
        case binding(BindingAction<State>)
        case changePhotoTapped
        case takePhotoTapped
        case chooseFromLibraryTapped
        case removePhotoTapped
        case photoCaptured(Data)
        case cropConfirmed(Data)
        case cropCanceled
        case restoreNameTapped
        case cancelTapped
        case saveTapped
        case saveCompleted(Bool)
        case delegate(Delegate)

        enum Delegate: Equatable {
            case saved
        }
    }

    @Dependency(\.profileRepository) var profileRepository
    @Dependency(\.dismiss) var dismiss

    private let log = Log.scoped("ProfileEditFeature")

    var body: some ReducerOf<Self> {
        BindingReducer()
        Reduce { state, action in
            switch action {
            case .binding(\.draftName):
                state.draftName = String(state.draftName.prefix(Self.nameMaxLength))
                state.saveFailed = false
                return .none

            case .binding:
                return .none

            case .changePhotoTapped:
                state.isSourceDialogPresented = true
                return .none

            case .takePhotoTapped:
                state.isSourceDialogPresented = false
                state.isCameraPresented = true
                return .none

            case .chooseFromLibraryTapped:
                state.isSourceDialogPresented = false
                state.isLibraryPresented = true
                return .none

            case .removePhotoTapped:
                state.isSourceDialogPresented = false
                state.photoAction = .remove
                state.draftPhoto = nil
                state.saveFailed = false
                return .none

            case let .photoCaptured(data):
                state.isCameraPresented = false
                state.isLibraryPresented = false
                state.cropSource = data
                return .none

            case let .cropConfirmed(data):
                state.cropSource = nil
                state.photoAction = .replace
                state.draftPhoto = data
                state.saveFailed = false
                return .none

            case .cropCanceled:
                state.cropSource = nil
                return .none

            case .restoreNameTapped:
                state.draftName = ""
                state.saveFailed = false
                return .none

            case .cancelTapped:
                return .run { _ in await dismiss() }

            case .saveTapped:
                return save(&state)

            case .saveCompleted(true):
                log.info("profile save ok")
                state.isSaving = false
                return .run { send in
                    await send(.delegate(.saved))
                    await dismiss()
                }

            case .saveCompleted(false):
                log.warn("profile save failed")
                state.isSaving = false
                state.saveFailed = true
                return .none

            case .delegate:
                return .none
            }
        }
    }

    private func save(_ state: inout State) -> Effect<Action> {
        guard !state.isSaving else { return .none }
        let trimmed = state.trimmedDraftName
        let nameChanged = trimmed != state.savedAlternateName
        let photo = state.draftPhoto
        let uploadsPhoto = state.photoAction == .replace && photo != nil
        // Removing when no server photo exists is a visual no-op — skip the call.
        let removesPhoto = state.photoAction == .remove && state.serverImageUrl != nil

        guard nameChanged || uploadsPhoto || removesPhoto else {
            return .run { _ in await dismiss() }
        }

        log.info("begin profile save nameChanged=\(nameChanged) uploadsPhoto=\(uploadsPhoto) removesPhoto=\(removesPhoto)")
        state.isSaving = true
        state.saveFailed = false
        return .run { send in
            do {
                if nameChanged {
                    try await profileRepository.updateName(trimmed.isEmpty ? nil : trimmed)
                }
                if uploadsPhoto, let photo {
                    try await profileRepository.uploadPicture(photo, "image/jpeg")
                } else if removesPhoto {
                    try await profileRepository.deletePicture()
                }
                await send(.saveCompleted(true))
            } catch {
                await send(.saveCompleted(false))
            }
        }
    }
}
