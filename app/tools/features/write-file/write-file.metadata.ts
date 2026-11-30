import { ToolNameEnum, type IToolMetadata } from "../../contracts";

export const writeFileSyncToolMetadata: IToolMetadata = {
  type: "function",
  function: {
    name: ToolNameEnum.WriteFile,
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
}