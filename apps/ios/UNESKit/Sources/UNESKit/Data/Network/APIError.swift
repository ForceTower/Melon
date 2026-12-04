import Foundation

enum APIError: Error, Equatable {
    case invalidResponse
    case server(status: Int, message: String?)
    /// 2xx response whose envelope had `ok: false` or no `data`.
    case emptyEnvelope
}
