import CryptoKit
import Foundation

struct SpotlightDiff: Equatable, Sendable {
    var disciplinesToIndex: [SpotlightDiscipline] = []
    var disciplineIdsToDelete: [String] = []
    var messagesToIndex: [SpotlightMessage] = []
    var messageIdsToDelete: [String] = []
    var evaluationsToIndex: [SpotlightEvaluation] = []
    var evaluationIdsToDelete: [String] = []
    var lecturesToIndex: [SpotlightLecture] = []
    var lectureIdsToDelete: [String] = []
    var sessionsToIndex: [SpotlightSession] = []
    var sessionIdsToDelete: [String] = []
    var personalEventsToIndex: [SpotlightPersonalEvent] = []
    var personalEventIdsToDelete: [String] = []
    var wipeAll = false

    var isEmpty: Bool {
        disciplinesToIndex.isEmpty && disciplineIdsToDelete.isEmpty
            && messagesToIndex.isEmpty && messageIdsToDelete.isEmpty
            && evaluationsToIndex.isEmpty && evaluationIdsToDelete.isEmpty
            && lecturesToIndex.isEmpty && lectureIdsToDelete.isEmpty
            && sessionsToIndex.isEmpty && sessionIdsToDelete.isEmpty
            && personalEventsToIndex.isEmpty && personalEventIdsToDelete.isEmpty
            && !wipeAll
    }

    static func compute(ledger: SpotlightIndexLedger, snapshot: SpotlightSnapshot?) -> SpotlightDiff {
        guard let snapshot else {
            // A signed-out fresh install (empty ledger) never issues delete-alls.
            return SpotlightDiff(wipeAll: !ledger.isEmpty)
        }
        var diff = SpotlightDiff()
        (diff.disciplinesToIndex, diff.disciplineIdsToDelete) = delta(ledger.disciplines, snapshot.disciplines)
        (diff.messagesToIndex, diff.messageIdsToDelete) = delta(ledger.messages, snapshot.messages)
        (diff.evaluationsToIndex, diff.evaluationIdsToDelete) = delta(ledger.evaluations, snapshot.evaluations)
        (diff.lecturesToIndex, diff.lectureIdsToDelete) = delta(ledger.lectures, snapshot.lectures)
        (diff.sessionsToIndex, diff.sessionIdsToDelete) = delta(ledger.sessions, snapshot.sessions)
        (diff.personalEventsToIndex, diff.personalEventIdsToDelete) = delta(ledger.personalEvents, snapshot.personalEvents)
        return diff
    }

    /// Ledger ids no longer projected are sorted so the diff is deterministic.
    private static func delta<Item: Encodable & Identifiable>(
        _ digests: [String: String],
        _ items: [Item]
    ) -> (toIndex: [Item], toDelete: [String]) where Item.ID == String {
        var current: Set<String> = []
        var toIndex: [Item] = []
        for item in items {
            current.insert(item.id)
            if digests[item.id] != SpotlightIndexLedger.digest(of: item) {
                toIndex.append(item)
            }
        }
        return (toIndex, digests.keys.filter { !current.contains($0) }.sorted())
    }
}

/// Persisted so app launches are delta-only: the launch emission diffs
/// against what previous runs indexed instead of re-sending the whole
/// mirror to the index.
struct SpotlightIndexLedger: Equatable, Codable, Sendable {
    /// Bump when the app target's projection → index-item mapping changes:
    /// digests only cover projected content, so a mapping change must force
    /// a wipe + full re-index of otherwise-unchanged items.
    static let schemaVersion = 8

    /// The app target picks entity types by `#available`, so an OS upgrade
    /// changes what the same digests map to — a mismatch is treated like a
    /// schema bump.
    static var currentPlatform: Int { ProcessInfo.processInfo.operatingSystemVersion.majorVersion }

    var version: Int = SpotlightIndexLedger.schemaVersion
    var platform: Int = SpotlightIndexLedger.currentPlatform
    var disciplines: [String: String] = [:]
    var messages: [String: String] = [:]
    var evaluations: [String: String] = [:]
    var lectures: [String: String] = [:]
    var sessions: [String: String] = [:]
    var personalEvents: [String: String] = [:]

    var isEmpty: Bool {
        disciplines.isEmpty && messages.isEmpty && evaluations.isEmpty
            && lectures.isEmpty && sessions.isEmpty && personalEvents.isEmpty
    }

    /// The kinds apply separately so one failed index write only holds
    /// back its own kind's ledger update (and retry).
    mutating func applyDisciplines(_ diff: SpotlightDiff) {
        Self.apply(&disciplines, indexed: diff.disciplinesToIndex, deleted: diff.disciplineIdsToDelete)
    }

    mutating func applyMessages(_ diff: SpotlightDiff) {
        Self.apply(&messages, indexed: diff.messagesToIndex, deleted: diff.messageIdsToDelete)
    }

    mutating func applyEvaluations(_ diff: SpotlightDiff) {
        Self.apply(&evaluations, indexed: diff.evaluationsToIndex, deleted: diff.evaluationIdsToDelete)
    }

    mutating func applyLectures(_ diff: SpotlightDiff) {
        Self.apply(&lectures, indexed: diff.lecturesToIndex, deleted: diff.lectureIdsToDelete)
    }

    mutating func applySessions(_ diff: SpotlightDiff) {
        Self.apply(&sessions, indexed: diff.sessionsToIndex, deleted: diff.sessionIdsToDelete)
    }

    mutating func applyPersonalEvents(_ diff: SpotlightDiff) {
        Self.apply(&personalEvents, indexed: diff.personalEventsToIndex, deleted: diff.personalEventIdsToDelete)
    }

    private static func apply<Item: Encodable & Identifiable>(
        _ digests: inout [String: String],
        indexed: [Item],
        deleted: [String]
    ) where Item.ID == String {
        for item in indexed {
            digests[item.id] = digest(of: item)
        }
        for id in deleted {
            digests[id] = nil
        }
    }

    /// Swift's `hashValue` is process-seeded and can't be persisted.
    static func digest(of value: some Encodable) -> String {
        let encoder = JSONEncoder()
        encoder.outputFormatting = .sortedKeys
        guard let data = try? encoder.encode(value) else { return "" }
        return SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
    }
}
