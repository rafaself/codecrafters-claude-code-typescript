import { getAvailableSkills } from "./get-available-skills";

function buildSkillsPrompt(
    skills: ReturnType<typeof getAvailableSkills>
): string {
    if (skills.length === 0) return "";

    return `# Skills
You have access to the following skills.
Load the full skill instructions when relevant to the current task.

${skills.map(skill =>
        `name: ${skill.name}\ndescription: ${skill.description}\nfilePath: ${skill.filePath}`
    ).join("\n\n")}`;
}

export function getSkillsBasePrompt(): string {
    return buildSkillsPrompt(getAvailableSkills());
}