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
You must load skills in order to execute an specific task.

## IMPORTANT NOTES
* If a skill matches the user's request, call the Skill tool with its name and follow the instructions it returns.
* If you are the main agent, you must load the body of any skill that declares \`context: fork\` in its frontmatter using the tool "LoadSkill" and pass it to a subagent as its prompt, rather than executing the skill yourself. You must pass exactly the body of the skill, without any other text more.
* Skills that define \`context: fork\` in their frontmatter must be executed by a subagent rather than directly by the main agent. You must NEVER execute a skill with context fork. When context: fork call a subagent with the tool CallSubagent.
* Skills with \`context: fork\` should pass the raw skill body to the subagent for execution.
* Expand consecutive, valid skill invocations only at the beginning of the user prompt. Stop expanding skills upon encountering the first argument or unrecognized skill invocation. Treat the entire remaining content as \`$ARGUMENTS\` and pass it unchanged to each expanded skill. For example:
** \`/apple /grape 4127\`: expand \`apple\` and \`grape\`, passing \`4127\` as \`$ARGUMENTS\` to both skills.
** \`/apple 4127 /grape\`: expand only \`apple\`, passing \`4127 /grape\` as \`$ARGUMENTS\`.
** \`/apple /pear 4127\`: if \`pear\` is not an available skill, expand only \`apple\`, passing \`/pear 4127\` as \`$ARGUMENTS\`.

## AVAILABLE SKILLS
You have access to the following skills.
Load the full skill instructions when relevant to the current task.

${skills.map(skill =>
    `name: ${skill.name}\ndescription: ${skill.description}\ncontext: ${skill.context}\nfilePath: ${skill.filePath}`
  ).join("\n\n")}
  
# LSP

- All line and character arguments are 1-based. 
- After modifying a file, read its updated contents before performing LSP operations that require a position. 
- Do not reuse positions obtained before an edit.`;
}

export function getSkillAwarenessPrompt(): string {
  return buildSkillAwarenessPrompt(getAvailableSkills());
}