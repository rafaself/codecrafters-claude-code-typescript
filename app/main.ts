import type { ChatCompletionMessageParam } from "openai/resources";
import { bootstrap } from "./bootstrap";
import { Tools } from "./tools";
import callApi from "./call_api";

async function main() {
  const { client, model, prompt } = bootstrap()
  const messages: ChatCompletionMessageParam[] = [{ role: "user", content: prompt }]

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