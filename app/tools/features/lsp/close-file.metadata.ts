import { ToolNameEnum, type IToolMetadata } from "../../contracts";

export const lspCloseFileToolMetadata: IToolMetadata = {
  type: "function",
  function: {
    name: ToolNameEnum.LSPCloseFileNotification,
    description: "Notify the LSP server that a file has been closed.",
    parameters: {
      type: "object",
      required: ["filePath"],
      properties: {
        filePath: {
          type: "string",
          description: "Absolute path, or a path relative to the agent's current working directory."
        }
      }
    }
  }
}