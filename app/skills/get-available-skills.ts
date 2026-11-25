import { resolve } from "node:path";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "zod";

type SkillData = {
	name: string
	description: string
	body: string
	filePath: string
}

const SkillMetadataSchema = z.object({
	name: z.string(),
	description: z.string()
});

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

		const { name, description } = SkillMetadataSchema.parse(
			parse(match[1])
		);
		const body = content.slice(match[0].length).trim();

		return { name, description, body, filePath };
	});

	return skills
}