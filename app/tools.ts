import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import type OpenAI from "openai";
import type { ChatCompletion, ChatCompletionToolMessageParam } from "openai/resources";
import { getSkillBodyFormatted } from "./skills";
import { agentLoop, lspClient } from "./agent-loop";
import { client, model } from "./config";
import { pathToFileURL } from "node:url";
import { basename } from "node:path";

enum Severity {
  Error = 1,
  Warning,
  Information,
  Hint
}

interface Diagnostic {
  range: {
    start: { line: number, character: number },
    end: { line: number, character: number }
  },
  severity: Severity,
  message: string
}

const lspDocumentsVersions = new Map<string, number>();
const documentsDiagnostics = new Map<string, Diagnostic[]>();

export class Tools {
  static AVAILABLE_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
    {
      type: "function",
      function: {
        name: "ReadFile",
        description: "Read and return the content of a file.",
        parameters: {
          type: "object",
          required: ["path"],
          properties: {
            path: {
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
          required: ["path", "content"],
          properties: {
            path: {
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
        name: "LSPSearch",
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
    },
    // {
    //   type: "function",
    //   function: {
    //     name: "LSPOpenFileNotification",
    //     description: "Notify the LSP server that a file has been opened. You must open a file before any operations within the file.",
    //     parameters: {
    //       type: "object",
    //       required: ["filePath"],
    //       properties: {
    //         filePath: {
    //           type: "string",
    //           description: "Absolute path, or a path relative to the agent's current working directory."
    //         }
    //       }
    //     }
    //   }
    // },
    // {
    //   type: "function",
    //   function: {
    //     name: "LSPCloseFileNotification",
    //     description: "Notify the LSP server that a file has been closed.",
    //     parameters: {
    //       type: "object",
    //       required: ["filePath"],
    //       properties: {
    //         filePath: {
    //           type: "string",
    //           description: "Absolute path, or a path relative to the agent's current working directory."
    //         }
    //       }
    //     }
    //   }
    // },
    // {
    //   type: "function",
    //   function: {
    //     name: "LSPChangeFileNotification",
    //     description: "Notify the LSP server that a file has been changed.",
    //     parameters: {
    //       type: "object",
    //       required: ["filePath", "content"],
    //       properties: {
    //         filePath: {
    //           type: "string",
    //           description: "Absolute path, or a path relative to the agent's current working directory."
    //         },
    //         content: {
    //           type: "string",
    //           description: "Content to be written to the file."
    //         }
    //       }
    //     }
    //   }
    // }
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

    var content: string = "";
    const toolCallsMessages: ChatCompletionToolMessageParam[] = []

    for (const toolCall of toolCalls) {
      const functionArgs = JSON.parse(toolCall.function.arguments);
      content = "";

      if (toolCall.function?.name === 'ReadFile') {
        content = this.readFileSyncTool(functionArgs.path);
        toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: content });
      }

      else if (toolCall.function?.name === 'WriteFile') {
        const functionArgs = JSON.parse(toolCall.function.arguments);
        const uri = pathToFileURL(functionArgs.path).href
        console.error("[WriteFile] " + JSON.stringify(functionArgs))

        this.writeFileSyncTool(functionArgs.path, functionArgs.content);

        // Init LSP File Change Handler
        if (lspClient) {
          const currentVersion = lspDocumentsVersions.get(uri);

          if (currentVersion === undefined) {
            const initialVersion = 1;

            await lspClient.notify("textDocument/didOpen", {
              textDocument: {
                uri,
                languageId: "python",
                version: initialVersion,
                text: functionArgs.content
              }
            });

            lspDocumentsVersions.set(uri, initialVersion);
          } else {
            const newVersion = currentVersion + 1;

            await lspClient.notify("textDocument/didChange", {
              textDocument: {
                uri,
                version: newVersion
              },
              contentChanges: [{ text: functionArgs.content }]
            });

            lspDocumentsVersions.set(uri, newVersion);
          }

          const notificationsResponse: any = await lspClient.notifications();

          for (const notification of notificationsResponse.notifications ?? []) {
            if (notification.method !== "textDocument/publishDiagnostics") continue;

            const { uri, version, diagnostics } = notification.params;
            const currentVersion = lspDocumentsVersions.get(uri);

            if (
              version !== undefined &&
              currentVersion !== undefined &&
              version !== currentVersion
            ) continue;

            documentsDiagnostics.set(
              uri,
              diagnostics.map((diagnostic: Diagnostic) => ({
                message: diagnostic.message,
                severity: diagnostic.severity,
                line: diagnostic.range.start.line - 1,
                character: diagnostic.range.start.character - 1
              }))
            );
          }
        }
        // Final LSP File Change Handler

        toolCallsMessages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: `Content written to the file.`
        });
      }

      else if (toolCall.function?.name === 'BashCommand') {
        var result: string;
        try {
          result = this.bashCommandTool(functionArgs.command)
        } catch (err) {
          result = `Error when trying to execute the command: ${err}`
        }
        toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: result });
      }

      else if (toolCall.function?.name === 'LoadSkill') {
        const functionArgs = JSON.parse(toolCall.function.arguments);
        const skillBodyFormatted = getSkillBodyFormatted(functionArgs.name, functionArgs.args?.split(" "));
        toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: skillBodyFormatted ?? "" })
      }

      else if (toolCall.function?.name === 'CallSubagent') {
        const prompt = functionArgs.prompt;
        console.log("Subagent prompt: " + prompt);
        const subagentMessage = await agentLoop(
          client,
          model,
          "You are a subagent, so you must run skills with context fork and not call a subagent again. The prompt given to you is: " + prompt
        );
        toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: "Skill ran in a separate context and returned:" + String(subagentMessage) });
      }

      // else if (toolCall.function?.name === "LSPOpenFileNotification") {
      //   const fileContent = this.readFileSyncTool(functionArgs.filePath);
      //   const uri = pathToFileURL(functionArgs.filePath).href
      //   const didOpenPayload = {
      //     method: "textDocument/didOpen",
      //     params: {
      //       textDocument: {
      //         uri,
      //         languageId: "python",
      //         version: 1,
      //         text: fileContent
      //       }
      //     }
      //   }

      //   lspDocumentsVersions.set(uri, 1)

      //   const notificationResponse = await lspClient?.notify(
      //     didOpenPayload.method,
      //     didOpenPayload.params
      //   )

      //   content = String(notificationResponse)
      // }

      // else if (toolCall.function?.name === "LSPCloseFileNotification") {
      //   const uri = pathToFileURL(functionArgs.filePath).href

      //   if (!lspDocumentsVersions.get(uri)) content = `File **${uri}** has no version registered. Check if this file were opened before.`

      //   else {
      //     const closeNotificationPayload = {
      //       method: "textDocument/didClose",
      //       params: {
      //         textDocument: {
      //           uri,
      //         }
      //       }
      //     }

      //     const closeFileNotificationResponse = await lspClient?.notify(
      //       closeNotificationPayload.method,
      //       closeNotificationPayload.params
      //     )

      //     lspDocumentsVersions.delete(uri)

      //     content = String(closeFileNotificationResponse)
      //   }
      // }

      // else if (toolCall.function?.name === "LSPChangeFileNotification") {
      //   const uri = pathToFileURL(functionArgs.filePath).href
      //   const currentVersion = lspDocumentsVersions.get(uri)

      //   if (!currentVersion) content = `File **${uri}** has no version registered. Check if this file were opened before.`
      //   else {
      //     const newVersion = currentVersion + 1;
      //     const closeNotificationPayload = {
      //       method: "textDocument/didChange",
      //       params: {
      //         textDocument: { uri, version: newVersion },
      //         contentChanges: [{ text: functionArgs.content }]
      //       }
      //     }

      //     const closeFileNotificationResponse = await lspClient?.notify(
      //       closeNotificationPayload.method,
      //       closeNotificationPayload.params
      //     )

      //     lspDocumentsVersions.set(uri, newVersion)

      //     content = String(closeFileNotificationResponse)
      //   }
      // }

      else if (toolCall.function?.name === "LSPSearch") {
        const uri = pathToFileURL(functionArgs.filePath).href

        if (!lspDocumentsVersions.get(uri)) {
          const initialVersion = 1;
          try {
            const fileContent = this.readFileSyncTool(functionArgs.filePath);
            const didOpenPayload = {
              method: "textDocument/didOpen",
              params: {
                textDocument: {
                  uri,
                  languageId: "python",
                  version: initialVersion,
                  text: fileContent
                }
              }
            }

            lspDocumentsVersions.set(uri, initialVersion)

            await lspClient?.notify(
              didOpenPayload.method,
              didOpenPayload.params
            )
          } catch (e: any) {
            console.error("[ERROR HERE!]", JSON.stringify(e))
            throw (e)
          }
        }

        if (functionArgs.operation === "goToDefinition") {
          const definitionPayload = {
            method: "textDocument/definition",
            params: {
              textDocument: { uri },
              position: { line: functionArgs.line - 1, character: functionArgs.character - 1 }
            }
          }
          const definitionResponse: any = await lspClient?.request(
            definitionPayload.method,
            definitionPayload.params
          )
          content = `${basename(definitionResponse.uri)} at ${definitionResponse.range.start.line + 1}:${definitionResponse.range.start.character + 1}`
        }

        else if (functionArgs.operation === "findReferences") {
          const referencesPayload = {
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
            referencesPayload.method,
            referencesPayload.params
          )

          if (!findReferenceResponse?.length) {
            content = "No references found."
          } else {
            for (const value of findReferenceResponse) {
              content = content.concat(`${basename(value.uri)} at ${value.range.start.line + 1}:${value.range.start.character + 1}\n`)
            }
          }
        }
        toolCallsMessages.push({ role: "tool", tool_call_id: toolCall.id, content: `${content}. Latest diagnostics: ${JSON.stringify([...documentsDiagnostics.entries()])}.` })
      }

      // console.error(JSON.stringify({ role: "tool", tool_call_id: toolCall.id, content }))
    }

    console.error(toolCallsMessages)

    return toolCallsMessages
  }
}