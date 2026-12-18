import ComposableArchitecture
import Foundation

/// Approves, from this phone, an assistant's sign-in that is waiting on the
/// sign-in page's QR code.
@Reducer
struct ConnectRequestFeature {
    @ObservableState
    struct State: Equatable {
        let code: String
        var phase: Phase = .loading
        /// Optional permissions the student turned on; all start off.
        var granted: Set<ConnectScope> = []
        var submission: Submission?
        @Presents var alert: AlertState<Never>?

        init(code: String) {
            self.code = code
        }

        var request: ConnectRequest? {
            if case let .ready(request) = phase { request } else { nil }
        }
    }

    enum Phase: Equatable, Sendable {
        case loading
        case ready(ConnectRequest)
        case approved(ConnectRequest)
        case denied
        case expired
        case claimedByAnother
        case rateLimited
        case failed
    }

    enum Submission: Equatable, Sendable {
        case approving, denying
    }

    enum Action: Equatable {
        case task
        case claimed(ConnectRequest)
        case claimFailed(ConnectRequestError)
        case retryTapped
        case scopeToggled(ConnectScope, isOn: Bool)
        case approveTapped
        case denyTapped
        case approved
        case denied
        case approveFailed(ConnectRequestError)
        case denyFailed(ConnectRequestError)
        case doneTapped
        case alert(PresentationAction<Never>)
        case delegate(Delegate)

        enum Delegate: Equatable {
            case approved
            case finished
        }
    }

    @Dependency(\.connectRequestsRepository) var repository
    @Dependency(\.analytics) var analytics

    private let log = Log.scoped("ConnectRequestFeature")

    private enum CancelID { case claim, submit }

    var body: some ReducerOf<Self> {
        Reduce { state, action in
            switch action {
            case .task:
                analytics.screen(Screens.connectRequest)
                // The view's task reruns on every appearance; only a request
                // still waiting on its first answer is claimed.
                guard state.phase == .loading else { return .none }
                return claim(state.code)

            case let .claimed(request):
                state.phase = .ready(request)
                return .none

            case let .claimFailed(error):
                state.phase = switch error {
                case .expired: .expired
                case .claimedByAnother: .claimedByAnother
                case .rateLimited: .rateLimited
                case .connection: .failed
                }
                return .none

            case .retryTapped:
                state.phase = .loading
                return claim(state.code)

            case let .scopeToggled(scope, isOn):
                guard state.request?.offeredScopes.contains(scope) == true, state.submission == nil else { return .none }
                if isOn {
                    state.granted.insert(scope)
                } else {
                    state.granted.remove(scope)
                }
                return .none

            case .approveTapped:
                guard let request = state.request, state.submission == nil else { return .none }
                state.submission = .approving
                let granted = state.granted
                let scopes = [ConnectedApp.readScope] + request.offeredScopes
                    .filter { granted.contains($0) }
                    .map(\.rawValue)
                log.info("approve extras=\(scopes.count - 1)")
                return .run { send in
                    do {
                        try await repository.approve(request.id, scopes)
                        await send(.approved)
                    } catch let error as ConnectRequestError {
                        await send(.approveFailed(error))
                    } catch {
                        await send(.approveFailed(.connection))
                    }
                }
                .cancellable(id: CancelID.submit, cancelInFlight: true)

            case .denyTapped:
                guard let request = state.request, state.submission == nil else { return .none }
                state.submission = .denying
                log.info("deny")
                return .run { send in
                    do {
                        try await repository.deny(request.id)
                        await send(.denied)
                    } catch let error as ConnectRequestError {
                        await send(.denyFailed(error))
                    } catch {
                        await send(.denyFailed(.connection))
                    }
                }
                .cancellable(id: CancelID.submit, cancelInFlight: true)

            case .approved:
                state.submission = nil
                guard let request = state.request else { return .none }
                state.phase = .approved(request)
                return .send(.delegate(.approved))

            case .denied:
                state.submission = nil
                state.phase = .denied
                return .none

            case let .approveFailed(error):
                state.submission = nil
                settle(error, state: &state, message: .connectRequestApproveError)
                return .none

            case let .denyFailed(error):
                state.submission = nil
                settle(error, state: &state, message: .connectRequestDenyError)
                return .none

            case .doneTapped:
                return .send(.delegate(.finished))

            case .alert, .delegate:
                return .none
            }
        }
        .ifLet(\.$alert, action: \.alert)
    }

    private func claim(_ code: String) -> Effect<Action> {
        .run { send in
            do {
                await send(.claimed(try await repository.claim(code)))
            } catch let error as ConnectRequestError {
                await send(.claimFailed(error))
            } catch {
                await send(.claimFailed(.connection))
            }
        }
        .cancellable(id: CancelID.claim, cancelInFlight: true)
    }

    /// A request the server no longer holds ends the screen; anything else
    /// leaves it ready to try again.
    private func settle(
        _ error: ConnectRequestError,
        state: inout State,
        message: LocalizedStringResource
    ) {
        switch error {
        case .expired:
            state.phase = .expired
        case .claimedByAnother:
            state.phase = .claimedByAnother
        case .rateLimited, .connection:
            state.alert = AlertState { TextState(String.localized(message)) }
        }
    }
}
