import AppIntents
import UNESKit

enum UNESOnscreenAnnotator {
    static let identifier: OnscreenEntityAnnotator = { entity in
        switch entity {
        case .discipline:
            EntityIdentifier(for: DisciplineEntity.self, identifier: entity.spotlightIdentifier)
        case .message:
            EntityIdentifier(for: MessageEntity.self, identifier: entity.spotlightIdentifier)
        }
    }
}
