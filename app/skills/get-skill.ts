import { getAvailableSkills } from "./get-available-skills";


/*
  This function returns a skill by its name.
  If no skill skill is found, it returns undefined.
*/
export function getSkillByName(skillName: string) {
  var availableSkills = getAvailableSkills();
  var skill = availableSkills.find(el => el.name === skillName)
  console.log(skillName, skill)
  return skill
}