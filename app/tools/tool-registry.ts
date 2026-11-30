import { AVAILABLE_TOOLS, type RegisteredTool } from "./constants";
import { isToolName, type IToolMetadata, type ToolName } from "./contracts";

export class ToolRegistry {
  private readonly tools = new Map<ToolName, RegisteredTool>();

  constructor(tools: readonly RegisteredTool[]) {
    for (const tool of tools) {
      this.register(tool);
    }
  }

  private register(tool: RegisteredTool): void {
    const name = tool.definition.function.name;

    if (!isToolName(name)) {
      throw new Error(`Invalid tool name: ${name}.`);
    }

    if (this.tools.has(name)) {
      throw new Error(`Duplicate tool: ${name}.`);
    }

    this.tools.set(name, tool);
  }

  get(name: ToolName): RegisteredTool | undefined {
    return this.tools.get(name);
  }

  public getTools(): RegisteredTool[] {
    return [...this.tools.values()];
  }

  getDefinitions() {
    return [...this.tools.values()].map(tool => tool.definition);
  }
}