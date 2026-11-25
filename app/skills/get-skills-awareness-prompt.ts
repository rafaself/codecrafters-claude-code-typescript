import { getAvailableSkills } from "./get-available-skills";

/*
  This function build the skill awareness prompt.
  Skills awareness prompt is the prompt feeded in the system prompt for the agent.
  With this prompt the agent is aware of all the skills available in the project.
  It receives the name, description and filePath of the skill.
  Given the name and description of the skill, he agent consider convenient to call a skill
*/
function buildSkillAwarenessPrompt(
  skills: ReturnType<typeof getAvailableSkills>
): string {
  if (skills.length === 0) return "";

  return `# Skills
You have access to the following skills.
Load the full skill instructions when relevant to the current task.

${skills.map(skill =>
    `name: ${skill.name}\ndescription: ${skill.description}\nfilePath: ${skill.filePath}`
  ).join("\n\n")}
  
If a skill matches the user's request, call the Skill tool with its name
and follow the instructions it returns.`;
}

export function getSkillAwarenessPrompt(): string {
  return buildSkillAwarenessPrompt(getAvailableSkills());
}