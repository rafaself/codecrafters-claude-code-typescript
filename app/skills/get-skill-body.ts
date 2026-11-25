import { getAvailableSkills } from "./get-available-skills";

/*
  This function extracts the body from a given skill by name.
  If no skill is found or if the skill found has no body, it returns undefined.
*/
export function getSkillBody(name: string): string | undefined {
  const skills = getAvailableSkills()
  const skill = skills.find(el => el.name === name)

  return skill?.body
}