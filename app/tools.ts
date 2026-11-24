import { readFileSync } from "node:fs";
import type { ChatCompletion, ChatCompletionToolMessageParam } from "openai/resources";

export class Tools {
	static readFileSyncTool(
		filePath: string,
		encoding: BufferEncoding = "utf-8"
	): string {
		return readFileSync(filePath, encoding);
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
			if (toolCall.function?.name === 'Read') {
				const functionArgs = JSON.parse(toolCall.function.arguments)
				fileContent = this.readFileSyncTool(functionArgs.file_path);
				toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: fileContent })
			}
		}

		return toolCallsMessages
	}
}