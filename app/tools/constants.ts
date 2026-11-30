import type { ChatCompletionFunctionTool } from "openai/resources";
import type { IToolMetadata, ToolSignature } from "./contracts";

import {
  readFileSyncTool,
  readFileSyncToolMetadata,
} from "./features/read-file";

import {
  writeFileSyncTool,
  writeFileSyncToolMetadata,
} from "./features/write-file";

import {
  bashCommandTool,
  bashCommandToolMetadata,
} from "./features/bash-command";

import {
  loadSkillTool,
  loadSkillToolMetadata,
} from "./features/load-skill";

import {
  callSubagentToolMetadata,
} from "./features/subagent";

import {
  lspCloseFileTool,
  lspCloseFileToolMetadata,
  lspFindReferencesTool,
  lspGoToDefinitionTool,
  lspGoToDefinitionMetadata,
} from "./features/lsp";
import { lspFindReferencesMetadata } from "./features/lsp/find-references.metadata";
import { callSubagentTool } from "./features/subagent/subagent.tool";

export type RegisteredTool = {
  fn: ToolSignature<any, any>;
  definition: IToolMetadata;
};

export const AVAILABLE_TOOLS: readonly RegisteredTool[] = [
  { fn: readFileSyncTool, definition: readFileSyncToolMetadata },
  { fn: writeFileSyncTool, definition: writeFileSyncToolMetadata },
  { fn: bashCommandTool, definition: bashCommandToolMetadata },
  { fn: loadSkillTool, definition: loadSkillToolMetadata },
  { fn: callSubagentTool, definition: callSubagentToolMetadata },
  { fn: lspGoToDefinitionTool, definition: lspGoToDefinitionMetadata },
  { fn: lspFindReferencesTool, definition: lspFindReferencesMetadata },
  { fn: lspCloseFileTool, definition: lspCloseFileToolMetadata },
];