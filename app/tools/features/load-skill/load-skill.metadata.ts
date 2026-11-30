import { ToolNameEnum, type IToolMetadata } from "../../contracts";

export const loadSkillToolMetadata: IToolMetadata = {
  type: "function",
  function: {
    name: ToolNameEnum.LoadSkill,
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
}