import { getSkillBodyFormatted } from "../../../skills";

export function loadSkillTool(args: { name: string, args: string }): string {
  return getSkillBodyFormatted(args.name, args.args);
}