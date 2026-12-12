import Foundation

enum AssistantsLinks {
    static let connectorAddress = "https://mcp.unes.forcetower.dev/mcp"
    static let site = URL(string: "https://unes.forcetower.dev/assistentes")!
}

struct AssistantStep: Equatable, Sendable {
    var title: LocalizedStringResource
    var body: LocalizedStringResource
}

enum AssistantGuide: String, Equatable, Sendable, CaseIterable, Identifiable {
    case claude, chatGPT, gemini, other

    var id: String { rawValue }

    /// Product names stay as they are in every language.
    var label: String {
        switch self {
        case .claude: "Claude"
        case .chatGPT: "ChatGPT"
        case .gemini: "Gemini"
        case .other: .localized(.assistantsGuideOther)
        }
    }

    var steps: [AssistantStep] {
        switch self {
        case .claude:
            [
                AssistantStep(title: .assistantsStepsClaudeOpenTitle, body: .assistantsStepsClaudeOpenBody),
                AssistantStep(title: .assistantsStepsPasteTitle, body: .assistantsStepsClaudePasteBody),
                .signIn,
                .ask,
            ]
        case .chatGPT:
            [
                AssistantStep(title: .assistantsStepsChatgptOpenTitle, body: .assistantsStepsChatgptOpenBody),
                AssistantStep(title: .assistantsStepsChatgptAddTitle, body: .assistantsStepsChatgptAddBody),
                AssistantStep(title: .assistantsStepsSignInTitle, body: .assistantsStepsChatgptSignInBody),
                .ask,
            ]
        case .gemini:
            [
                AssistantStep(title: .assistantsStepsGeminiOpenTitle, body: .assistantsStepsGeminiOpenBody),
                AssistantStep(title: .assistantsStepsPasteTitle, body: .assistantsStepsGeminiPasteBody),
                .signIn,
                .ask,
            ]
        case .other:
            [
                AssistantStep(title: .assistantsStepsOtherFindTitle, body: .assistantsStepsOtherFindBody),
                AssistantStep(title: .assistantsStepsPasteTitle, body: .assistantsStepsOtherPasteBody),
                .signIn,
                .ask,
            ]
        }
    }
}

extension AssistantStep {
    fileprivate static let signIn = AssistantStep(title: .assistantsStepsSignInTitle, body: .assistantsStepsSignInBody)
    fileprivate static let ask = AssistantStep(title: .assistantsStepsAskTitle, body: .assistantsStepsAskBody)
}
