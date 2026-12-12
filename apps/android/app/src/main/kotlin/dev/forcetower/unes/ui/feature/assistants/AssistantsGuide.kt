package dev.forcetower.unes.ui.feature.assistants

import dev.forcetower.unes.R

internal data class AssistantStep(
    val titleRes: Int,
    val bodyRes: Int,
)

private val signIn = AssistantStep(R.string.assistants_step_sign_in_title, R.string.assistants_step_sign_in_body)
private val ask = AssistantStep(R.string.assistants_step_ask_title, R.string.assistants_step_ask_body)

internal enum class AssistantGuide(
    val labelRes: Int,
    val steps: List<AssistantStep>,
) {
    Claude(
        labelRes = R.string.assistants_guide_claude,
        steps = listOf(
            AssistantStep(R.string.assistants_claude_open_title, R.string.assistants_claude_open_body),
            AssistantStep(R.string.assistants_step_paste_title, R.string.assistants_claude_paste_body),
            signIn,
            ask,
        ),
    ),
    ChatGpt(
        labelRes = R.string.assistants_guide_chatgpt,
        steps = listOf(
            AssistantStep(R.string.assistants_chatgpt_open_title, R.string.assistants_chatgpt_open_body),
            AssistantStep(R.string.assistants_chatgpt_add_title, R.string.assistants_chatgpt_add_body),
            AssistantStep(R.string.assistants_step_sign_in_title, R.string.assistants_chatgpt_sign_in_body),
            ask,
        ),
    ),
    Gemini(
        labelRes = R.string.assistants_guide_gemini,
        steps = listOf(
            AssistantStep(R.string.assistants_gemini_open_title, R.string.assistants_gemini_open_body),
            AssistantStep(R.string.assistants_step_paste_title, R.string.assistants_gemini_paste_body),
            signIn,
            ask,
        ),
    ),
    Other(
        labelRes = R.string.assistants_guide_other,
        steps = listOf(
            AssistantStep(R.string.assistants_other_open_title, R.string.assistants_other_open_body),
            AssistantStep(R.string.assistants_step_paste_title, R.string.assistants_other_paste_body),
            signIn,
            ask,
        ),
    ),
}
