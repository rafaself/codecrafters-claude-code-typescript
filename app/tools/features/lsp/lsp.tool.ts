import { lspGoToDefinitionTool } from "./go-to-definition.tool";
import { lspFindReferencesTool } from "./find-references.tool";

export async function LSPTool(args: { operation: "goToDefinition" | "findReferences", args: { path: string, line: number, character: number } }) {
  switch (args.operation) {
    case 'goToDefinition':
      return await lspGoToDefinitionTool(args.args);
    case 'findReferences':
      return await lspFindReferencesTool(args.args);
  }
}