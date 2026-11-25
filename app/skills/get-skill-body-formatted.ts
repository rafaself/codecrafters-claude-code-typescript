import { getSkillByName } from "./get-skill"

export function getSkillBodyFormatted(prompt: string) {
    var skillName = prompt.match(/^\/(\S+)/)?.[1]

    if (!skillName) return;

    var skill = getSkillByName(skillName)

    if (!skill) return;

    var promptsArgs = prompt.split(" ").splice(1)
    var skillBody = skill.body

    for (var i = 0; i < promptsArgs.length; i++) {
        skillBody = skillBody.replace(`$${i}`, promptsArgs[i]);
    }

    // Also replace $ARGUMENTS with all args joined by space
    skillBody = skillBody.replace('$ARGUMENTS', promptsArgs.join(' '));

    return skillBody
}