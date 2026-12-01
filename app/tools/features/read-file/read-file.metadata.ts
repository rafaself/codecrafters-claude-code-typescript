import { ToolNameEnum, type IToolMetadata } from "../../contracts";

export const readFileSyncToolMetadata: IToolMetadata = {
  type: "function",
  function: {
    name: ToolNameEnum.Read,
    description: "Read and return the content of a file.",
    parameters: {
      type: "object",
      required: ["file_path"],
      properties: {
        path: {
          type: "string",
          description: "The path of the file to read."
        }
      },
    }
  }
}