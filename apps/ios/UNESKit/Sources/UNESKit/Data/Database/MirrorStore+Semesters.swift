import Foundation
import GRDB

extension MirrorStore {
    /// Suggestions only — the upload field is free text, since a student can
    /// legitimately tag something from a term that never reached the mirror.
    func uploadSemesterLabels() async throws -> [String] {
        let codes = try await writer.read { db in
            try SemesterRecord
                .order(Column("startDate").desc)
                .fetchAll(db)
                .map(\.code)
        }
        var seen = Set<String>()
        return codes.map(DisciplinesFormat.semesterLabel).filter { seen.insert($0).inserted }
    }
}
