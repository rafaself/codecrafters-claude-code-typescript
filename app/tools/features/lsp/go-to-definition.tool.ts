import { basename } from "node:path"
import { lspClient } from "../../../lsp"

export async function lspGoToDefinitionTool(args: { uri: string, line: number, character: number }) {
  const definitionPayload = {
    method: "textDocument/definition",
    params: {
      textDocument: { uri: args.uri },
      position: { line: args.line - 1, character: args.character - 1 }
    }
  }
  const definitionResponse: any = await lspClient.request(
    definitionPayload.method,
    definitionPayload.params
  )

  return `${basename(definitionResponse.uri)} at ${definitionResponse.range.start.line + 1}:${definitionResponse.range.start.character + 1}`
}