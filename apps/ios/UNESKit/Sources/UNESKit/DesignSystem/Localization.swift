import Foundation

extension String {
    /// In views prefer `Text(.symbol)` directly. This exists because
    /// `String(localized: .symbol)` resolves to the `String.LocalizationValue`
    /// overload, which the generated symbols don't extend.
    static func localized(_ resource: LocalizedStringResource) -> String {
        String(localized: resource)
    }
}
