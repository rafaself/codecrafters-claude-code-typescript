import { resolve } from "node:path";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { SkillMetadataSchema, type SkillData } from "./skills.contracts";


/*
  This function returns all the available skills inside .claude/skills/*.
  It returns an array of objects representing each skill following the contract below. 
  {
    name: string;
    description: string;
    body: string;
    filePath: string;
  }
  If no skill is found, it returns an empty array.
*/
export function getAvailableSkills(): SkillData[] {
  const skillsBasePath = ".claude/skills";

  if (!existsSync(skillsBasePath)) return [];

  const skillsFilesPath = readdirSync(skillsBasePath, {
    withFileTypes: true
  })
    .filter(el => el.isDirectory())
    .map(el => resolve(skillsBasePath, el.name, "SKILL.md"))
    .filter(filePath => existsSync(filePath));

  const skills = skillsFilesPath.map(filePath => {
    const content = readFileSync(filePath, "utf-8");
    const match = content.match(
      /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/
    );

    if (!match) {
      throw new Error(`Missing front matter: ${filePath}`);
    }

    const { name, description, context } = SkillMetadataSchema.parse(
      parse(match[1])
    );
    const body = content.slice(match[0].length).trim();

    return { name, description, context, body, filePath };
  });

  return skills
}