import Foundation

enum AssistantsFormat {
    static func permissions(of app: ConnectedApp) -> String {
        let extras = app.extraPermissionCount
        return extras == 0 ? .localized(.assistantsPermissionsReadOnly) : .localized(.assistantsPermissionsCount(extras))
    }

    /// "desde 1 de out. · último uso há 2 h" in pt-BR.
    static func detail(of app: ConnectedApp, now: Date, calendar: Calendar = .current) -> String {
        let since = String.localized(.assistantsSince(connectedDate(app.connectedAt, now: now, calendar: calendar)))
        guard let lastRefreshedAt = app.lastRefreshedAt else { return since }
        return since + " · " + .localized(.assistantsLastUsed(lastUse(lastRefreshedAt, now: now)))
    }

    /// The year only shows once it stops being this one.
    static func connectedDate(_ date: Date, now: Date, calendar: Calendar = .current) -> String {
        let day = Date.FormatStyle.dateTime.day().month(.abbreviated)
        let isThisYear = calendar.isDate(date, equalTo: now, toGranularity: .year)
        return date.formatted(isThisYear ? day : day.year())
    }

    /// Held a minute back so the formatter never falls into seconds.
    static func lastUse(_ date: Date, now: Date) -> String {
        let formatter = RelativeDateTimeFormatter()
        formatter.unitsStyle = .short
        return formatter.localizedString(for: min(date, now.addingTimeInterval(-60)), relativeTo: now)
    }
}
