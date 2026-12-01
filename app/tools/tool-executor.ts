import type {
  ChatCompletionMessageFunctionToolCall,
  ChatCompletionToolMessageParam,
} from "openai/resources";

import type { ToolRegistry } from "./tool-registry";
import { isToolName } from "./contracts";
import { getLSPDiagnostics } from "../lsp/update-diagnostics";

export class ToolExecutor {
  constructor(private readonly registry: ToolRegistry) { }

  private formatToolResult(result: unknown): string {
    if (typeof result === "string") {
      return result;
    }

    if (result === undefined) {
      return "Tool executed successfully.";
    }

    return JSON.stringify(result, null, 2) ?? String(result);
  }

  private getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  private async executeToolCall(
    toolCall: ChatCompletionMessageFunctionToolCall,
  ): Promise<ChatCompletionToolMessageParam> {
    const toolName = toolCall.function.name;
    console.error("[TOOL CALL DATA] " + JSON.stringify(toolCall));
    let content: string;

    try {
      if (!isToolName(toolName)) {
        throw new Error(`Invalid tool name: "${toolName}".`);
      }

      const tool = this.registry.get(toolName);

      if (!tool) {
        throw new Error(`Tool "${toolName}" is not registered.`);
      }

      const args = JSON.parse(toolCall.function.arguments);
      const result = await tool.fn(args);

      content = this.formatToolResult(result);
    } catch (error) {
      content = `Tool ${toolName} execution failed: ${this.getErrorMessage(error)}`;
    }

    console.error(`[TOOL CALL RESPONSE] ${toolName}: ` + content);

    const lspDiagosticts = await getLSPDiagnostics()

    content = content.concat(`
      <new-diagnostics>
        The following new diagnostic issues were detected:
        ${JSON.stringify(lspDiagosticts)}
      </new-diagnostics>`
    );

    return {
      role: "tool",
      tool_call_id: toolCall.id,
      content,
    };
  }

  public async executeToolCalls(
    toolCalls: ChatCompletionMessageFunctionToolCall[],
  ): Promise<ChatCompletionToolMessageParam[]> {
    const messages: ChatCompletionToolMessageParam[] = [];

    for (const toolCall of toolCalls) {
      messages.push(await this.executeToolCall(toolCall));
    }

    return messages;
  }
}