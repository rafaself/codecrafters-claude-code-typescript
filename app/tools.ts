import { readFileSync, writeFileSync } from "node:fs";
import type OpenAI from "openai";
import type { ChatCompletion, ChatCompletionToolMessageParam } from "openai/resources";

export class Tools {
	static AVAILABLE_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
		{
			type: "function",
			function: {
				name: "ReadFile",
				description: "Read and return the content of a file.",
				parameters: {
					type: "object",
					required: ["file_path"],
					properties: {
						file_path: {
							type: "string",
							description: "The path of the file to read."
						}
					},
				}
			}
		},
		{
			type: "function",
			function: {
				name: "WriteFile",
				description: "Write content to a file.",
				parameters: {
					type: "object",
					required: ["file_path", "content"],
					properties: {
						file_path: {
							type: "string",
							description: "The path of the file to write to."
						},
						content: {
							type: "string",
							description: "The content to write to the file."
						}
					}
				}
			}
		}
	]

	static readFileSyncTool(
		filePath: string,
		encoding: BufferEncoding = "utf-8"
	): string {
		return readFileSync(filePath, encoding);
	}

	static writeFileSyncTool(
		filePath: string,
		content: string,
		encoding: BufferEncoding = "utf-8"
	) {
		return writeFileSync(filePath, content, encoding)
	}

	static handleToolCalls(choices: ChatCompletion.Choice[]): ChatCompletionToolMessageParam[] {
		const toolCalls = choices.flatMap(
			choice => choice.message.tool_calls
				?.filter(toolCall => toolCall.type === 'function') ?? []
		);

		if (!toolCalls.length) return []

		var fileContent: string = "";
		const toolCallsMessages: ChatCompletionToolMessageParam[] = []

		for (const toolCall of toolCalls) {
			if (toolCall.function?.name === 'ReadFile') {
				const functionArgs = JSON.parse(toolCall.function.arguments);
				fileContent = this.readFileSyncTool(functionArgs.file_path);
				toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: fileContent });
			} else if (toolCall.function?.name === 'WriteFile') {
				const functionArgs = JSON.parse(toolCall.function.arguments);
				this.writeFileSyncTool(functionArgs.file_path, functionArgs.content);
				toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: "Content written to the file." });
			}
		}

		return toolCallsMessages
	}
}