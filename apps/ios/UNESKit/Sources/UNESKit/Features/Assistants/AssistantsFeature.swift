import ComposableArchitecture
import Foundation

@Reducer
struct AssistantsFeature {
    @ObservableState
    struct State: Equatable {
        var guide: AssistantGuide = .claude
        var apps: IdentifiedArrayOf<ConnectedApp> = []
        var phase: Phase = .loading
        var disconnecting: Set<ConnectedApp.ID> = []
        var isAddressCopied = false
        /// "Último uso" is told relative to when the list was read.
        var loadedAt = Date.distantPast
        var isScannerPresented = false
        /// The last code read wasn't a UNES sign-in page's.
        var isScanRejected = false
        @Shared(.appStorage(FeatureFlags.qrConnectEnabledKey)) var isQRConnectEnabled = false
        @Presents var confirmDisconnect: ConfirmationDialogState<Action.ConfirmDisconnect>?
        @Presents var alert: AlertState<Never>?

        /// Debug builds skip the gate, as the Eu shortcuts do.
        var offersScanner: Bool {
            #if DEBUG
            true
            #else
            isQRConnectEnabled
            #endif
        }
    }

    enum Phase: Equatable, Sendable {
        case loading, loaded, failed
    }

    enum Action: Equatable {
        case task
        case refreshRequested
        case retryTapped
        case appsLoaded([ConnectedApp])
        case appsFailed
        case guideSelected(AssistantGuide)
        case copyAddressTapped
        case copyFeedbackExpired
        case disconnectTapped(ConnectedApp.ID)
        case confirmDisconnect(PresentationAction<ConfirmDisconnect>)
        case disconnected(ConnectedApp.ID)
        case disconnectFailed(ConnectedApp.ID)
        case scanTapped
        case scannerPresentationChanged(Bool)
        case scanned(String)
        case alert(PresentationAction<Never>)
        case delegate(Delegate)

        enum ConfirmDisconnect: Equatable, Sendable {
            case confirmed(ConnectedApp.ID)
        }

        enum Delegate: Equatable {
            case openConnect(code: String)
        }
    }

    @Dependency(\.connectedAppsRepository) var connectedAppsRepository
    @Dependency(\.pasteboard) var pasteboard
    @Dependency(\.continuousClock) var clock
    @Dependency(\.date) var date
    @Dependency(\.analytics) var analytics

    private let log = Log.scoped("AssistantsFeature")

    private enum CancelID { case load, copyFeedback }

    var body: some ReducerOf<Self> {
        Reduce { state, action in
            switch action {
            case .task:
                analytics.screen(Screens.assistants)
                if state.phase != .loaded {
                    state.phase = .loading
                }
                return load()

            case .refreshRequested:
                return load()

            case .retryTapped:
                state.phase = .loading
                return load()

            case let .appsLoaded(apps):
                state.apps = IdentifiedArray(apps, uniquingIDsWith: { first, _ in first })
                state.phase = .loaded
                state.loadedAt = date.now
                return .none

            case .appsFailed:
                // A refresh that fails keeps the list already on screen.
                if state.phase != .loaded {
                    state.phase = .failed
                }
                return .none

            case let .guideSelected(guide):
                state.guide = guide
                return .none

            case .copyAddressTapped:
                state.isAddressCopied = true
                return .run { send in
                    await pasteboard.copy(AssistantsLinks.connectorAddress)
                    try await clock.sleep(for: .seconds(2))
                    await send(.copyFeedbackExpired)
                }
                .cancellable(id: CancelID.copyFeedback, cancelInFlight: true)

            case .copyFeedbackExpired:
                state.isAddressCopied = false
                return .none

            case let .disconnectTapped(id):
                guard let app = state.apps[id: id], !state.disconnecting.contains(id) else { return .none }
                state.confirmDisconnect = .disconnect(app)
                return .none

            case let .confirmDisconnect(.presented(.confirmed(id))):
                guard state.apps[id: id] != nil, state.disconnecting.insert(id).inserted else { return .none }
                log.info("disconnect assistant")
                return .run { [log] send in
                    do {
                        try await connectedAppsRepository.disconnect(id)
                        await send(.disconnected(id))
                    } catch APIError.server(status: 404, _) {
                        log.info("assistant was already disconnected")
                        await send(.disconnected(id))
                    } catch {
                        await send(.disconnectFailed(id))
                    }
                }

            case let .disconnected(id):
                state.disconnecting.remove(id)
                state.apps.remove(id: id)
                return .none

            case let .disconnectFailed(id):
                state.disconnecting.remove(id)
                state.alert = AlertState {
                    TextState(String.localized(.assistantsDisconnectError))
                }
                return .none

            case .scanTapped:
                state.isScanRejected = false
                state.isScannerPresented = true
                return .none

            case let .scannerPresentationChanged(isPresented):
                state.isScannerPresented = isPresented
                return .none

            case let .scanned(payload):
                // The camera keeps reporting codes until the sheet is gone.
                guard state.isScannerPresented else { return .none }
                guard case let .connect(code) = Deeplinks.parse(payload) else {
                    state.isScanRejected = true
                    return .none
                }
                state.isScannerPresented = false
                state.isScanRejected = false
                return .send(.delegate(.openConnect(code: code)))

            case .confirmDisconnect, .alert, .delegate:
                return .none
            }
        }
        .ifLet(\.$confirmDisconnect, action: \.confirmDisconnect)
        .ifLet(\.$alert, action: \.alert)
    }

    private func load() -> Effect<Action> {
        .run { send in
            do {
                let apps = try await connectedAppsRepository.list()
                await send(.appsLoaded(apps))
            } catch {
                await send(.appsFailed)
            }
        }
        .cancellable(id: CancelID.load, cancelInFlight: true)
    }
}

extension ConfirmationDialogState where Action == AssistantsFeature.Action.ConfirmDisconnect {
    static func disconnect(_ app: ConnectedApp) -> Self {
        ConfirmationDialogState(titleVisibility: .visible) {
            TextState(String.localized(.assistantsDisconnectTitle(app.name)))
        } actions: {
            ButtonState(role: .destructive, action: .confirmed(app.id)) {
                TextState(String.localized(.assistantsDisconnect))
            }
            ButtonState(role: .cancel) {
                TextState(String.localized(.commonCancel))
            }
        } message: {
            TextState(String.localized(.assistantsDisconnectMessage))
        }
    }
}
