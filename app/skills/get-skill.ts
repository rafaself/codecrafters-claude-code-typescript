import { getAvailableSkills } from "./get-available-skills";

export function getSkillByName(skillName: string) {
    var availableSkills = getAvailableSkills();
    var skill = availableSkills.find(el => el.name === skillName)
    return skill
}