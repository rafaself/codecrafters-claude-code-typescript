import { properties } from "zod";
import { ToolNameEnum, type IToolMetadata } from "../../contracts";

export const callSubagentToolMetadata: IToolMetadata = {
  type: "function",
  function: {
    name: ToolNameEnum.CallSubagent,
    description: "Call a subagent to handle a task.",
    parameters: {
      type: "object",
      required: ["prompt"],
      additionalProperties: false,
      properties: {
        prompt: {
          type: "string",
          description: "The prompt to be sent to the subagent."
        }
      }
    }
  }
}