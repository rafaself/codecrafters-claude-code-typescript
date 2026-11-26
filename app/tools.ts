import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import type OpenAI from "openai";
import type { ChatCompletion, ChatCompletionToolMessageParam } from "openai/resources";
import { getSkillBodyFormatted } from "./skills";
import { agentLoop, lspClient } from "./agent-loop";
import { client, model } from "./config";
import { pathToFileURL } from "node:url";
import { basename } from "node:path";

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
    },
    {
      type: "function",
      function: {
        name: "LSP",
        description: "Returns the file, line, and character where a symbol is defined.",
        parameters: {
          type: "object",
          properties: {
            operation: {
              type: "string",
              enum: ["goToDefinition", "findReferences"]
            },
            filePath: {
              type: "string",
              description: "Absolute path, or a path relative to the agent's current working directory."
            },
            line: {
              type: "integer",
              minimum: 1,
              description: "1-based line number of the symbol."
            },
            character: {
              type: "integer",
              minimum: 1,
              description: "1-based character offset in UTF-16 code units (same as character count for ASCII)."
            }
          },
          required: ["operation", "filePath", "line", "character"]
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
        const uri = pathToFileURL(functionArgs.file_path).href
        fileContent = this.readFileSyncTool(functionArgs.file_path);
        console.error("WriteFile: " + JSON.stringify(functionArgs))
        const notificationPayload = {
          method: "textDocument/didOpen",
          params: {
            textDocument: {
              uri,
              languageId: "python",
              version: 1,
              text: fileContent
            }
          }
        }
        const notificationResponse = await lspClient?.notify(
          notificationPayload.method,
          notificationPayload.params
        )

        this.writeFileSyncTool(functionArgs.file_path, functionArgs.content);
        const lspChangePayload = {
          method: "textDocument/didChange",
          params: {
            textDocument: { uri, version: 2 },
            contentChanges: [{ text: functionArgs.content }]
          }
        }
        const writeResponse = await lspClient?.notify(
          lspChangePayload.method,
          lspChangePayload.params
        )

        const closeNotificationPayload = {
          method: "textDocument/didClose",
          params: {
            textDocument: {
              uri,
            }
          }
        }
        await lspClient?.notify(
          closeNotificationPayload.method,
          closeNotificationPayload.params
        )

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
        console.error("[LOG] Calling subagent...")
        console.log("Subagent prompt: " + prompt);
        const subagentMessage = await agentLoop(
          client,
          model,
          "You are a subagent, so you must run skills with context fork and not call a subagent again. The prompt given to you is: " + prompt
        );
        toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: "Skill ran in a separate context and returned:" + String(subagentMessage) });
      } else if (toolCall.function?.name === "LSP") {
        const functionArgs = JSON.parse(toolCall.function.arguments);
        const uri = pathToFileURL(functionArgs.filePath).href

        console.error("LSP: " + JSON.stringify(functionArgs))

        fileContent = this.readFileSyncTool(functionArgs.filePath);
        const notificationPayload = {
          method: "textDocument/didOpen",
          params: {
            textDocument: {
              uri,
              languageId: "python",
              version: 1,
              text: fileContent
            }
          }
        }
        const notificationResponse = await lspClient?.notify(
          notificationPayload.method,
          notificationPayload.params
        )

        var defLookUpPayload: any = {};
        var content = ""

        if (functionArgs.operation === "goToDefinition") {
          defLookUpPayload = {
            method: "textDocument/definition",
            params: {
              textDocument: { uri },
              position: { line: functionArgs.line - 1, character: functionArgs.character - 1 }
            }
          }
          const definitionResponse: any = await lspClient?.request(
            defLookUpPayload.method,
            defLookUpPayload.params
          )
          content = `${basename(definitionResponse.uri)} at ${definitionResponse.range.start.line + 1}:${definitionResponse.range.start.character + 1}`
          const closeNotificationPayload = {
            method: "textDocument/didClose",
            params: {
              textDocument: {
                uri,
              }
            }
          }
          await lspClient?.notify(
            closeNotificationPayload.method,
            closeNotificationPayload.params
          )
        } else if (functionArgs.operation === "findReferences") {
          defLookUpPayload = {
            method: "textDocument/references",
            params: {
              textDocument: { uri },
              position: { line: functionArgs.line - 1, character: functionArgs.character - 1 },
              context: { includeDeclaration: true }
            }
          }
          /* 
            Response example:
            [
              {
                "uri": "file:///project/reports.py",
                "range": {
                  "start": {"line": 4, "character": 11},
                  "end": {"line": 4, "character": 16}
                }
              },
              {
                "uri": "file:///project/reports.py",
                "range": {
                  "start": {"line": 4, "character": 27},
                  "end": {"line": 4, "character": 32}
                }
              }
            ]
          */
          const findReferenceResponse: any = await lspClient?.request(
            "textDocument/didClose",
            defLookUpPayload.params
          )

          if (!findReferenceResponse?.length) {
            content = "No references found."
          } else {
            for (const value of findReferenceResponse) {
              content = content.concat(`${basename(value.uri)} at ${value.range.start.line + 1}:${value.range.start.character + 1}\n`)
            }
          }
          // console.log(content)


          // const references: Record<string, [number, number][]> = findReferenceResponse.reduce(
          //   (acc: any, next: any) => {
          //     var path = basename(next.uri)
          //     acc[path] ??= [];

          //     acc[path].push([
          //       next.range.start.line + 1,
          //       next.range.start.character + 1,
          //     ]);

          //     return acc;
          //   },
          //   {} as Record<string, [number, number][]>,
          // );

          // console.error(JSON.stringify(references))         // const references: Record<string, [number, number][]> = findReferenceResponse.reduce(
          //   (acc: any, next: any) => {
          //     var path = basename(next.uri)
          //     acc[path] ??= [];

          //     acc[path].push([
          //       next.range.start.line + 1,
          //       next.range.start.character + 1,
          //     ]);

          //     return acc;
          //   },
          //   {} as Record<string, [number, number][]>,
          // );

          // for (const [key, value] of Object.entries(references)) {
          //   content.concat(`\n${key}:\n${value.map(el => `Line ${el[0]}:${el[1]}`).join("\n\t")}`)
          //   console.error(content)
          // }
        }



        toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content })
      }
    }

    return toolCallsMessages
  }
}