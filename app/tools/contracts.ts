import type { ChatCompletionFunctionTool } from "openai/resources";

export enum ToolNameEnum {
  ReadFile = 'ReadFile',
  WriteFile = 'WriteFile',
  BashCommand = 'BashCommand',
  LSP = 'LSP',
  LoadSkill = 'LoadSkill',
  LSPCloseFileNotification = 'LSPCloseFileNotification',
  // LSPGotoDefinition = 'LSPGotoDefinition',
  // LSPFindReferences = 'LSPFindReferences',
  CallSubagent = 'CallSubagent',
}

export interface IToolMetadata extends ChatCompletionFunctionTool {
  function: ChatCompletionFunctionTool['function'] & {
    name: ToolNameEnum;
  };
}

export type ToolName = `${ToolNameEnum}`;
export type ToolSignature<TArgs = unknown, TResult = unknown> = (
  args: TArgs
) => TResult | Promise<TResult>;

const TOOL_NAMES = new Set<string>(
  Object.values(ToolNameEnum)
);

export function isToolName(name: string): name is ToolName {
  return TOOL_NAMES.has(name);
}
