import { basename } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

import {
  lspClient,
  lspDocumentsVersions,
  lspOpenFile,
  type Location
} from "../../../lsp";

interface FindReferencesArgs {
  path: string;
  line: number;
  character: number;
}

export async function lspFindReferencesTool(
  args: FindReferencesArgs
): Promise<string> {
  if (!lspClient) return "LSP not available.";
  const uri = pathToFileURL(args.path).href;

  if (!lspDocumentsVersions.has(uri)) {
    await lspOpenFile(args.path);
  }

  const response = await lspClient.request(
    "textDocument/references",
    {
      textDocument: { uri },
      position: {
        line: args.line - 1,
        character: args.character - 1
      },
      context: {
        includeDeclaration: true
      }
    }
  ) as Location[] | null;

  if (!response?.length) {
    return "No references found.";
  }

  return response.map(({ uri, range }) => {
    const filename = basename(fileURLToPath(uri));
    const line = range.start.line + 1;
    const character = range.start.character + 1;

    return `${filename} at ${line}:${character}`;
  }).join("\n");
}