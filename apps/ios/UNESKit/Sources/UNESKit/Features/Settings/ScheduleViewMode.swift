import Foundation

/// Device-local, like the theme; the grid is the default for everyone.
enum ScheduleViewMode: String, CaseIterable, Equatable, Sendable {
    case grid, list
}
