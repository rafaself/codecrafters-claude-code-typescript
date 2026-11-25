import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import type OpenAI from "openai";
import type { ChatCompletion, ChatCompletionToolMessageParam } from "openai/resources";
import { properties } from "zod";
import { getSkillBody, getSkillBodyFormatted } from "./skills";
import { agentLoop } from "./agent-loop";
import { client, model } from "./config";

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
    },
    {
      type: "function",
      function: {
        name: "BashCommand",
        description: "Execute bash command.",
        parameters: {
          type: "object",
          required: ["command"],
          properties: {
            command: {
              type: "string",
              description: "The bash command to execute."
            }
          }
        }
      }
    },
    {
      type: "function",
      function: {
        name: "LoadSkill",
        description: "Load a skill's instructions into the conversation.",
        parameters: {
          type: "object",
          required: ["name"],
          properties: {
            name: {
              type: "string",
              description: "The name of the skill to use"
            },
            args: {
              type: "string",
              description: "Optional arguments for the skill"
            }
          }
        }
      }
    },
    {
      type: "function",
      function: {
        name: "CallSubagent",
        description: "Call a subagent to handle a task.",
        parameters: {
          type: "object",
          required: ["prompt"],
          additionalProperties: false,
          prompt: {
            type: "string",
            description: "The prompt to be sent to the subagent."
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

  static bashCommandTool(command: string): string {
    return execSync(command, {
      encoding: "utf-8",
      timeout: 5000,
      cwd: process.cwd()
    })
  }

  static async handleToolCalls(choices: ChatCompletion.Choice[]): Promise<ChatCompletionToolMessageParam[]> {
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
      } else if (toolCall.function?.name === 'BashCommand') {
        const functionArgs = JSON.parse(toolCall.function.arguments);
        var result: string;
        try {
          result = this.bashCommandTool(functionArgs.command)
        } catch (err) {
          result = `Error when trying to execute the command: ${err}`
        }
        toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: result });
      } else if (toolCall.function?.name === 'LoadSkill') {
        const functionArgs = JSON.parse(toolCall.function.arguments);
        // if (functionArgs.args) {
        //   console.log(functionArgs)
        // }
        const skillBodyFormatted = getSkillBodyFormatted(functionArgs.name, functionArgs.args?.split(" "));
        toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: skillBodyFormatted ?? "" })
      } else if (toolCall.function?.name === 'CallSubagent') {
        const functionArgs = JSON.parse(toolCall.function.arguments);
        const prompt = functionArgs.prompt;
        console.log("Subagent prompt: " + prompt);
        const subagentMessage = await agentLoop(
          client,
          model,
          "You are a subagent, so you must run skills with context fork and not call a subagent again. The prompt given to you is: " + prompt
        );
        toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: "Skill ran in a separate context and returned:" + String(subagentMessage) });
      }
    }

    return toolCallsMessages
  }
}