import { ToolNameEnum, type IToolMetadata } from "../../contracts";

export const bashCommandToolMetadata: IToolMetadata = {
  type: "function",
  function: {
    name: ToolNameEnum.BashCommand,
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
}