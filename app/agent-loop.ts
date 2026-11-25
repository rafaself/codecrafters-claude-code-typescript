import type OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources";
import { buildSkillPromptsArr, getSkillAwarenessPrompt } from "./skills";
import callApi from "./call_api";
import { Tools } from "./tools";

export async function agentLoop(client: OpenAI, model: string, prompt: string) {
  const messages: ChatCompletionMessageParam[] = [];
  var systemPrompt = "";

  const skillsBasePrompt = getSkillAwarenessPrompt();
  if (skillsBasePrompt) systemPrompt = systemPrompt.concat(skillsBasePrompt);

  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });

  const skillBodyFormattedArr = buildSkillPromptsArr(prompt)
  if (skillBodyFormattedArr.length) {
    skillBodyFormattedArr.forEach(skillBody => messages.push({ role: "user", content: skillBody }))
  } else {
    messages.push({ role: "user", content: prompt })
  }

  console.log(messages.at(-1)?.content ?? prompt)

  do {
    const response = await callApi(client, model, messages)
    var choices = response.choices
    messages.push(...choices.map(choice => choice.message))
    const toolCallsMessages = await Tools.handleToolCalls(choices)
    if (toolCallsMessages.length) {
      messages.push(...toolCallsMessages)
    }
  } while (choices.some(choice => choice.finish_reason !== 'stop'));

  return messages.at(-1)?.content
}