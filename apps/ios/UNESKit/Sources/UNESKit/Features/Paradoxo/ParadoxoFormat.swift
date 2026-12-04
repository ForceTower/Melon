import Foundation

enum ParadoxoFormat {
    static func count(_ value: Int, locale: Locale = .autoupdatingCurrent) -> String {
        value.formatted(.number.grouping(.automatic).locale(locale))
    }

    static func percent(_ value: Int, locale: Locale = .autoupdatingCurrent) -> String {
        (Double(value) / 100).formatted(.percent.precision(.fractionLength(0)).locale(locale))
    }

    /// "+1,8" / "−2,3" (true minus sign).
    static func signedGrade(_ value: Double, locale: Locale = .autoupdatingCurrent) -> String {
        let sign = value < 0 ? "−" : "+"
        return sign + formatGrade(abs(value), locale: locale)
    }

    static func metric(of fact: ParadoxoPulseFact, locale: Locale = .autoupdatingCurrent) -> String {
        switch fact.kind {
        case .trend, .rising:
            signedGrade(fact.metric, locale: locale)
        case .brutal, .kind, .gap, .surprise, .signature:
            formatGrade(fact.metric, locale: locale)
        }
    }
}
