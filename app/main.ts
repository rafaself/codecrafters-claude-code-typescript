import type { ChatCompletionMessageParam } from "openai/resources";
import { bootstrap } from "./bootstrap";
import { Tools } from "./tools";
import callApi from "./call_api";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

async function main() {
  const { client, model, prompt } = bootstrap()
  const systemPromptArr = []

  const skillsBasePath = ".claude/skills"

  const skillsFilesPath = readdirSync
    (skillsBasePath, { withFileTypes: true })
    .filter(el => el.isDirectory())
    .map(el => resolve(el.parentPath, el.name, "SKILL.md"))
    .filter(filePath => existsSync(filePath))

  const skillsFrontmatters = skillsFilesPath.map(filePath => readFileSync(filePath, "utf-8").split("---").slice(1, 2))
  systemPromptArr.push(`# Skills\nYou have access to the following skills:\n${skillsFrontmatters.join("").trim()}`)

  const systemPrompt = systemPromptArr.join()

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: prompt }
  ]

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