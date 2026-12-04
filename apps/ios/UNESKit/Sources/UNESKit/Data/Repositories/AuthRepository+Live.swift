import ComposableArchitecture
import Foundation

private let log = Log.scoped("AuthRepository")

extension AuthRepository: DependencyKey {
    static let liveValue = AuthRepository(
        login: { username, password in
            @Dependency(\.apiClient) var apiClient
            @Dependency(\.sessionStore) var sessionStore
            @Dependency(\.sessionInvalidation) var sessionInvalidation

            log.info("login attempt username=\(username)")
            do {
                let dto: LoginResponseDTO = try await apiClient.post(
                    to: "api/auth/login",
                    body: LoginRequestDTO(username: username, password: password),
                    authorization: .unauthenticated
                )
                let session = dto.domain
                try refuseAnotherAccount(session, stored: sessionStore.current())
                try sessionStore.save(session)
                sessionStore.saveUpstreamCredentials(AccountCredentials(username: username, password: password))
                sessionInvalidation.clear()
                log.info("login ok userId=\(session.user.id)")
                return session
            } catch {
                throw AuthError(loginFailure: error)
            }
        },
        beginPasskeyLogin: {
            @Dependency(\.apiClient) var apiClient

            log.info("beginPasskeyLogin attempt")
            do {
                let dto: PasskeyOptionsResponseDTO = try await apiClient.post(
                    to: "api/passkey/authenticate/options",
                    body: PasskeyOptionsRequestDTO(username: nil),
                    authorization: .unauthenticated
                )
                let challenge = dto.domain
                log.info("beginPasskeyLogin ok sessionId=\(challenge.sessionId)")
                return challenge
            } catch {
                throw AuthError(passkeyFailure: error)
            }
        },
        completePasskeyLogin: { sessionId, assertion in
            @Dependency(\.apiClient) var apiClient
            @Dependency(\.sessionStore) var sessionStore
            @Dependency(\.sessionInvalidation) var sessionInvalidation

            log.info("completePasskeyLogin attempt sessionId=\(sessionId)")
            do {
                let dto: LoginResponseDTO = try await apiClient.post(
                    to: "api/passkey/authenticate/verify",
                    body: PasskeyVerifyRequestDTO(sessionId: sessionId, assertion: assertion),
                    authorization: .unauthenticated
                )
                let session = dto.domain
                try refuseAnotherAccount(session, stored: sessionStore.current())
                try sessionStore.save(session)
                sessionInvalidation.clear()
                log.info("completePasskeyLogin ok userId=\(session.user.id)")
                return session
            } catch {
                throw AuthError(passkeyFailure: error)
            }
        },
        companionSession: { machineId in
            @Dependency(\.apiClient) var apiClient
            @Dependency(\.sessionStore) var sessionStore

            // Sessions adopted from the legacy app can carry an empty refresh token.
            guard let current = sessionStore.current(), !current.refreshToken.isEmpty else {
                log.warn("companionSession skipped: no refreshable session")
                return nil
            }
            let dto: LoginResponseDTO = try await apiClient.post(
                to: "api/auth/companion-session",
                body: CompanionSessionRequestDTO(refreshToken: current.refreshToken, machineId: machineId)
            )
            log.info("companionSession ok userId=\(dto.user.id)")
            return dto.domain
        }
    )
}

/// Signing in over a stored session keeps its local mirror, so only that account may.
private func refuseAnotherAccount(_ session: Session, stored: Session?) throws {
    guard let stored, stored.user.id != session.user.id else { return }
    log.warn("login refused: userId=\(session.user.id) would inherit the local data of userId=\(stored.user.id)")
    throw AuthError.differentAccount
}

extension AuthError {
    fileprivate init(loginFailure error: any Error) {
        switch error {
        case let authError as AuthError:
            self = authError
        case APIError.server(400, _):
            log.warn("login failed: invalid credentials")
            self = .invalidCredentials
        case let APIError.server(status, message):
            log.warn("login failed: server \(status) message=\(message ?? "<none>")")
            self = .server(message)
        case is URLError:
            log.warn("login failed: transport", error: error)
            self = .network
        default:
            log.error("login failed: envelope deserialization", error: error)
            self = .server(nil)
        }
    }

    fileprivate init(passkeyFailure error: any Error) {
        switch error {
        case let authError as AuthError:
            self = authError
        case let APIError.server(status, message):
            log.warn("passkey failed: server \(status) message=\(message ?? "<none>")")
            self = .server(message)
        case is URLError:
            log.warn("passkey failed: transport", error: error)
            self = .network
        default:
            log.error("passkey failed: envelope deserialization", error: error)
            self = .server(nil)
        }
    }
}
