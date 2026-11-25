import { getAvailableSkills } from "./get-available-skills"
import { getSkillByName } from "./get-skill";
import { getSkillBodyFormatted } from "./get-skill-body-formatted"

/* 
  Given a prompt, verify if its content is related to skills and return an array of skills fed with the prompt args.
  If no skill is found, return an empty array.
  Expansion runs from the start of the prompt. 
  Every token that names a skill is expanded, and the first token that doesn't ends the run. 
  That token and everything after it become the argument text for every skill you expanded.
*/
export function buildSkillPromptsArr(prompt: string) {
  var promptArr = prompt.split("You are the main agent. You must follow strictly what is prompted to you. Answer exactly what the prompt is asking to. Execute the following prompt: ")[1].split(" ");
  var firstArgIndex = promptArr.findIndex(el => !el.startsWith('/'))

  var skillsCandidatesArr = promptArr.slice(0, firstArgIndex)
  var skillsNames = []
  var lastSkillIndex = 0;
  console.log(prompt, skillsCandidatesArr)

  for (var i = 0; i < skillsCandidatesArr.length; i++) {
    var skillName = skillsCandidatesArr[i].replace("/", "")
    var skill = getSkillByName(skillName);
    if (!skill) break;
    lastSkillIndex = i;
    skillsNames.push(skillName)
  }

  var skillArgs = promptArr.slice(lastSkillIndex + 1)

  var skillsPrompts: string[] = []
  skillsNames.forEach(skillName => {
    console.log("Logging skills names and args: ")
    console.log(skillName, ...skillArgs)
    var skillBodyFormatted = getSkillBodyFormatted(skillName, ...skillArgs)
    if (!skillBodyFormatted) return;
    skillsPrompts.push(skillBodyFormatted)
  })

  console.error("Skills built: " + skillsPrompts)

  return skillsPrompts
}