import SwiftUI

struct FeatureTag: View {
    enum Kind: Equatable, Sendable {
        case beta, new

        var label: LocalizedStringResource {
            switch self {
            case .beta: .commonBeta
            case .new: .commonNew
            }
        }
    }

    var kind: Kind

    private let tone = UNESColor.readable(0xE85D4E)

    init(_ kind: Kind) {
        self.kind = kind
    }

    var body: some View {
        Text(kind.label)
            .textCase(.uppercase)
            .font(.system(size: 8.5, weight: .heavy))
            .tracking(0.5)
            .foregroundStyle(tone)
            .padding(.horizontal, 6)
            .padding(.vertical, 3)
            .background(tone.opacity(0.11), in: Capsule())
            .overlay {
                Capsule().strokeBorder(tone.opacity(0.28))
            }
    }
}

#Preview {
    HStack(spacing: 12) {
        FeatureTag(.beta)
        FeatureTag(.new)
    }
    .padding(28)
    .background(UNESColor.card)
}
