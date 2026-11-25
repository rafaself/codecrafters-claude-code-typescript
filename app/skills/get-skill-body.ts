import { getAvailableSkills } from "./get-available-skills";

export function getSkillBody(name: string) {
    const skills = getAvailableSkills()
    const skill = skills.find(el => el.name === name)

    if (!skill?.body) throw Error('This skill has no body description.')

    return skill.body
}