import type OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources";

export default async function callApi(client: OpenAI, model: string, messages: ChatCompletionMessageParam[]) {
	const response = await client.chat.completions.create({
		model: model,
		messages: messages,
		tools: [
			{
				type: "function",
				function: {
					name: "Read",
					description: "Read and return the content of a file.",
					parameters: {
						type: "object",
						properties: {
							file_path: {
								type: "string",
								description: "The path of the file to read."
							}
						},
						required: ["file_path"]
					}
				}
			}
		]
	});

	if (!response.choices || response.choices.length === 0) {
		throw new Error("no choices in response");
	}

	return response
}