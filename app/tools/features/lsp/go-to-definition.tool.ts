import { basename } from "node:path"
import { lspClient, lspDocumentsVersions, lspOpenFile } from "../../../lsp"
import { pathToFileURL } from "node:url"

export async function lspGoToDefinitionTool(args: { path: string, line: number, character: number }) {
  if (!lspClient) return "LSP not available.";

  const uri = pathToFileURL(args.path).href

  const hasVersion = lspDocumentsVersions.has(uri);
  if (!hasVersion) await lspOpenFile(args.path);

  const definitionPayload = {
    method: "textDocument/definition",
    params: {
      textDocument: { uri: uri },
      position: { line: args.line - 1, character: args.character - 1 }
    }
  }
  const definitionResponse: any = await lspClient.request(
    definitionPayload.method,
    definitionPayload.params
  )

  if (definitionResponse === null) return `The request ${JSON.stringify(args)} returned **null**.`;

  return `Defined in ${basename(definitionResponse.uri)}:${definitionResponse.range.start.line + 1}:${definitionResponse.range.start.character + 1}`
}