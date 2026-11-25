/*
  This file is supposed to wrap types, parses, validators, interfaces, etc.
*/

import z from "zod"

export type SkillData = {
  name: string;
  description: string;
  body: string;
  context?: string;
  filePath: string;
}

export const SkillMetadataSchema = z.object({
  name: z.string(),
  description: z.string(),
  context: z.string().optional(),
});