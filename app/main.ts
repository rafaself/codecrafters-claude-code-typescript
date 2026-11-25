import type { ChatCompletionMessageParam } from "openai/resources";
import { bootstrap } from "./bootstrap";
import { Tools } from "./tools";
import callApi from "./call_api";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { getAvailableSkills, getSkillBodyFormatted, getSkillsBasePrompt } from "./skills";

async function main() {
  const { client, model, prompt } = bootstrap();
  const messages: ChatCompletionMessageParam[] = [];
  var systemPrompt = "";
  var initialUserPrompt = "";

  const skillsBasePrompt = getSkillsBasePrompt();
  if (skillsBasePrompt) systemPrompt = systemPrompt.concat(skillsBasePrompt);

  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });

  const skillBodyFormatted = getSkillBodyFormatted(prompt)
  initialUserPrompt = skillBodyFormatted ? skillBodyFormatted : prompt;

  messages.push({ role: "user", content: initialUserPrompt })

  do {
    const response = await callApi(client, model, messages)
    var choices = response.choices
    messages.push(...choices.map(choice => choice.message))
    const toolCallsMessages = Tools.handleToolCalls(choices)
    if (toolCallsMessages.length) {
      messages.push(...toolCallsMessages)
    }
  } while (choices.some(choice => choice.finish_reason !== 'stop'));

  console.log(messages.at(-1)?.content)
}

main();
