import { getSkillByName } from "./get-skill"

/*
  Returns the skill body formatted with the args parsed.
  For example, a skill can have a body such as "Deploy in the region $0".
  Where the arg $0 is the region parsed through a prompt such as /deploy us-east-1 (/deploy $0).
*/
export function getSkillBodyFormatted(skillName: string, ...skillArgs: string[]) {
  var skill = getSkillByName(skillName)

  if (!skill) throw Error(`No skill found with the following name: ${skillName}.`);

  var skillBody = skill.body

  if (skillArgs.length) {
    skillBody = skillBody.replace(/\$(ARGUMENTS|\d+)\b/g, (match, key) => {
      if (key === "ARGUMENTS") {
        return skillArgs.join(" ");
      }

      return skillArgs[Number(key)] ?? match;
    });
  }

  // console.log("Skill name: " + skillName + " Skill args: " + skillArgs + " Skill body: " + skillBody)

  return skillBody
}