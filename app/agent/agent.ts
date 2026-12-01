import type OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources";
import { ToolRegistry } from "../tools/tool-registry";
import { AVAILABLE_TOOLS, type RegisteredTool } from "../tools/constants";
import { ToolNameEnum, type IToolMetadata } from "../tools/contracts";
import { client, model } from "../config";
import { ToolExecutor } from "../tools"
import { APIError } from "openai";
import { buildSkillPromptsArr, getSkillAwarenessPrompt } from "../skills";

abstract class Agent {
  protected readonly tools: IToolMetadata[];
  protected readonly toolExecutor: ToolExecutor;
  protected readonly messages: ChatCompletionMessageParam[];
  protected readonly maxIterations = 42;
  protected static readonly maxDepth = 1;

  constructor(
    protected readonly systemPrompt: string,
    protected readonly toolRegistry: ToolRegistry,
    public readonly depth: number,
  ) {
    if (!Number.isInteger(depth) || depth < 0) {
      throw new Error(`Invalid agent depth: ${depth}.`);
    }

    if (depth > Agent.maxDepth) {
      throw new Error(
        `Maximum agent depth (${Agent.maxDepth}) exceeded.`
      );
    }

    this.tools = this.toolRegistry.getDefinitions();
    this.toolExecutor = new ToolExecutor(this.toolRegistry, this);

    const skillsBasePrompt = getSkillAwarenessPrompt();
    if (skillsBasePrompt) systemPrompt = systemPrompt.concat(skillsBasePrompt); console.error(skillsBasePrompt);

    this.messages = [{ role: "system", content: systemPrompt }];
  }

  private async call(client: OpenAI, model: string, messages: ChatCompletionMessageParam[]) {
    const response = await client.chat.completions.create({
      model: model,
      messages: messages,
      tools: this.tools
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }

    return response
  }

  async run(prompt: string) {
    if (prompt.startsWith("/")) {
      const skillBodyFormattedArr = buildSkillPromptsArr(prompt);
      skillBodyFormattedArr.forEach(skillBody => this.messages.push({ role: "user", content: skillBody }));
    } else {
      this.messages.push({ role: "user", content: prompt });
    }

    try {
      for (let i = 0; i < this.maxIterations; i++) {
        const response = await this.call(client, model, this.messages);

        const choice = response.choices[0];

        if (!choice) {
          throw new Error("No completion choice returned.");
        }

        const { message, finish_reason } = choice;

        this.messages.push(message);

        const toolCalls = message.tool_calls?.filter(
          toolCall => toolCall.type === "function"
        ) ?? [];

        if (finish_reason === "stop") {
          console.log(message.content);
          return message.content;
        }

        if (finish_reason !== "tool_calls") {
          throw new Error(`Unexpected finish reason: ${finish_reason}.`);
        }

        if (!toolCalls.length) {
          throw new Error("No function tool calls returned.");
        }

        const toolMessages =
          await this.toolExecutor.executeToolCalls(toolCalls);

        this.messages.push(...toolMessages);
      }

      throw new Error(
        `Agent exceeded the maximum of ${this.maxIterations} iterations.`
      );
    }
    catch (e) {
      if (e instanceof APIError) {
        console.error('[ERROR] Details:', JSON.stringify(e.error, null, 2));
      } else {
        console.error('[ERROR] Plain Details:', e);
      }
      throw e;
    }
  }

  public getAvailableTools(): RegisteredTool[] {
    return this.toolRegistry.getTools();
  }
}

export type { Agent };

export class MainAgent extends Agent {
  constructor() {
    super(
      `
You are the main agent. You must follow strictly what is prompted to you. Answer exactly what the prompt is asking to.

# Skills

- You must follow strictly what is stated in the skills guidances in **IMPORTANT NOTES** and must execute what is in the body of the skill if it's your duty.
- Skills that define \`context: fork\` in their scope must be **executed by a subagent** rather than directly by you. 
- You must **NEVER execute a skill with context fork**. When context: fork call a subagent with the tool CallSubagent.

# Language Server Protocol (LSP)

- Use LSP for semantic code navigation instead of guessing symbol definitions or references.
- After goToDefinition, read the returned implementation before explaining or modifying it.
- Use exact 1-based line and character positions.
- Use numbered file content to determine line positions.
- Inspect references before changing a symbol's API contract.
- After editing files, inspect diagnostics and resolve any introduced issues.
- Recalculate symbol positions after modifying a file.
- Never claim an LSP operation succeeded if its tool call failed.
- Preserve unrelated files and symbols.`,
      new ToolRegistry(AVAILABLE_TOOLS),
      0,
    );
  }
}

export class Subagent extends Agent {
  constructor(
    parent: Agent,
  ) {
    super(
      "You are a subagent. You're **allowed** to **run skills with context fork** and must never call a subagent again.",
      new ToolRegistry(AVAILABLE_TOOLS.filter(
        tool => tool.definition.function.name !== ToolNameEnum.CallSubagent
      )),
      parent.depth + 1,
    );
  }
}