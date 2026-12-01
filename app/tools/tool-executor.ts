import type {
  ChatCompletionMessageFunctionToolCall,
  ChatCompletionToolMessageParam,
} from "openai/resources";

import type { ToolRegistry } from "./tool-registry";
import { isToolName, ToolNameEnum } from "./contracts";
import { getLSPDiagnostics } from "../lsp/update-diagnostics";
import type { Agent } from "../agent/agent";

export class ToolExecutor {
  constructor(private readonly registry: ToolRegistry, private readonly caller?: Agent) { }

  private formatToolResult(result: unknown): string {
    var resultFormatted: string;

    if (typeof result === "string") {
      resultFormatted = result;
    } else if (result === undefined) {
      resultFormatted = "Tool executed successfully.";
    } else {
      return JSON.stringify(result, null, 2) ?? String(result);
    }

    return resultFormatted;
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
      if (tool.definition.function.name === ToolNameEnum.CallSubagent) args.caller = this.caller;

      const result = await tool.fn(args);

      content = this.formatToolResult(result);
    } catch (error) {
      content = `Tool ${toolName} execution failed: ${this.getErrorMessage(error)}`;
    }

    const lspDiagosticts = await getLSPDiagnostics(50);
    content = content.concat(lspDiagosticts);

    console.error("[CONTENT IN THE TOOL RESPONSE] " + content)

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