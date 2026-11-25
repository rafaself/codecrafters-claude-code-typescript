import { getAvailableSkills } from "./get-available-skills";

function buildSkillsPrompt(
    skills: ReturnType<typeof getAvailableSkills>
): string {
    if (skills.length === 0) return "";

    return `# Skills
When the user's prompt starts with /, treat the first word as a skill name.

You have access to the following skills.
Load the full skill instructions when relevant to the current task.

${skills.map(skill =>
        `name: ${skill.name}\ndescription: ${skill.description}\nfilePath: ${skill.filePath}`
    ).join("\n\n")}`;
}

export function getSkillsPrompt(): string {
    return buildSkillsPrompt(getAvailableSkills());
}