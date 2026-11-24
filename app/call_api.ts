import type OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources";
import { Tools } from "./tools";

export default async function callApi(client: OpenAI, model: string, messages: ChatCompletionMessageParam[]) {
	const response = await client.chat.completions.create({
		model: model,
		messages: messages,
		tools: Tools.AVAILABLE_TOOLS
	});

	if (!response.choices || response.choices.length === 0) {
		throw new Error("no choices in response");
	}

	return response
}