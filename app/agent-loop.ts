import type OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources";
import { buildSkillPromptsArr, getSkillAwarenessPrompt } from "./skills";
import callApi from "./call_api";
import { Tools } from "./tools";
import { LSPClient } from "./lsp_client";
import { APIError } from "openai";

var depth = 0;
export const lspClient = await LSPClient.fromEnvironment()
console.error(lspClient)


export async function agentLoop(client: OpenAI, model: string, prompt: string) {
  if (depth > 1) throw Error('Maximum depth stack for subagents reached.')
  depth += 1;

  const messages: ChatCompletionMessageParam[] = [];
  var systemPrompt = "";

  if (depth === 1) {
    systemPrompt = "You are the main agent. You must follow strictly what is prompted to you. Answer exactly what the prompt is asking to. Also, you must follow strictly what is stated in the skills guidances in IMPORTANT NOTES and must execute what is in the body of the skill if it's your duty.";

    const skillsBasePrompt = getSkillAwarenessPrompt();
    if (skillsBasePrompt) systemPrompt = systemPrompt.concat(skillsBasePrompt);

    console.error("[LOG INIT] systemPrompt: " + systemPrompt + "\n[LOG END]")

    messages.push({ role: "system", content: systemPrompt });
  }

  if (prompt.startsWith("/")) {
    const skillBodyFormattedArr = buildSkillPromptsArr(prompt)
    skillBodyFormattedArr.forEach(skillBody => messages.push({ role: "user", content: skillBody }))
  } else {
    messages.push({ role: "user", content: prompt })
  }

  try {
    do {
      const response = await callApi(client, model, messages)

      var choices = response.choices
      messages.push(...choices.map(choice => choice.message))
      console.error("[MODEL CALL ", depth, "]")
      const toolCallsMessages = await Tools.handleToolCalls(choices)
      if (toolCallsMessages.length) {
        messages.push(...toolCallsMessages)
      }
    } while (choices.some(choice => choice.finish_reason !== 'stop'));
  }
  catch (e: any) {
    if (e instanceof APIError) {
      console.error('[ERROR] Details:', JSON.stringify(e.error, null, 2));
    } else {
      console.error('[ERROR] Plain Details:', JSON.stringify(e.error, null, 2));
    }
    throw e;
  }

  if (messages.at(-1)?.content) console.log(messages.at(-1)?.content)
}