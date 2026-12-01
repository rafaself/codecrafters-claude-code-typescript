import { lspGoToDefinitionTool } from "./go-to-definition.tool";
import { lspFindReferencesTool } from "./find-references.tool";

export async function LSPTool(args: { operation: "goToDefinition" | "findReferences", filePath: string, line: number, character: number }) {
  const { filePath: path, line, character } = args;

  switch (args.operation) {
    case 'goToDefinition':
      return await lspGoToDefinitionTool({ path, line, character });
    case 'findReferences':
      return await lspFindReferencesTool({ path, line, character });
  }
}