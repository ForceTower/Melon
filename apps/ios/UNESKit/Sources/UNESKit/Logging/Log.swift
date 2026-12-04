import Foundation

/// Besides OSLog, records at `info` and above ship to the Melon API's
/// `/api/logs`, which re-emits them to the OTel backend — the same sink the
/// v1 app feeds as `melon-ios`; this app shows up as `melon-iosv2`.
public enum Log {
    public static func scoped(_ tag: StaticString) -> ScopedLog {
        ScopedLog(tag: String(describing: tag))
    }
}

public struct ScopedLog: Sendable {
    let tag: String

    public func debug(_ message: String) {
        LogPipeline.shared.emit(.debug, tag: tag, message: message, error: nil)
    }

    public func info(_ message: String) {
        LogPipeline.shared.emit(.info, tag: tag, message: message, error: nil)
    }

    public func warn(_ message: String, error: (any Error)? = nil) {
        LogPipeline.shared.emit(.warn, tag: tag, message: message, error: error)
    }

    public func error(_ message: String, error: (any Error)? = nil) {
        LogPipeline.shared.emit(.error, tag: tag, message: message, error: error)
    }

    func write(_ level: LogLevel, _ message: String, error: (any Error)? = nil) {
        LogPipeline.shared.emit(level, tag: tag, message: message, error: error)
    }
}

enum LogLevel: Int, Comparable, Sendable {
    case debug
    case info
    case warn
    case error

    static func < (lhs: Self, rhs: Self) -> Bool { lhs.rawValue < rhs.rawValue }
}

struct LogPipeline: Sendable {
    static let shared = LogPipeline.live()

    let local: OSLogSink
    let remote: RemoteLogSink?
    let remoteFloor: LogLevel

    func emit(_ level: LogLevel, tag: String, message: String, error: (any Error)?) {
        let level = Self.isCancellation(error) ? min(level, .info) : level
        local.write(level, tag: tag, message: message, error: error)
        if level >= remoteFloor, let remote {
            remote.enqueue(level, tag: tag, message: message, error: error)
        }
    }

    /// Cancellation is expected lifecycle noise (task superseded, app
    /// backgrounded), not a failure — cap it at `info` so it stays out of
    /// error/warn health checks without touching call sites.
    static func isCancellation(_ error: (any Error)?) -> Bool {
        switch error {
        case is CancellationError: true
        case let urlError as URLError: urlError.code == .cancelled
        default: false
        }
    }

    private static func live() -> LogPipeline {
        let env = ProcessInfo.processInfo.environment
        let isPreview = env["XCODE_RUNNING_FOR_PREVIEWS"] == "1"
        let isTest = env["XCTestConfigurationFilePath"] != nil || env["XCTestSessionIdentifier"] != nil
        #if DEBUG
        let isScenario = DevelopmentScenario.isEnabled
        #else
        let isScenario = false
        #endif
        return LogPipeline(
            local: OSLogSink(),
            remote: isPreview || isTest || isScenario ? nil : RemoteLogSink(),
            remoteFloor: .info
        )
    }
}
