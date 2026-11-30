import { basename } from "node:path";
import { documentsDiagnostics, lspClient } from "../../../lsp";

/* 
  Response example:
  [
    {
      "uri": "file:///project/reports.py",
      "range": {
        "start": {"line": 4, "character": 11},
        "end": {"line": 4, "character": 16}
      }
    },
    {
      "uri": "file:///project/reports.py",
      "range": {
        "start": {"line": 4, "character": 27},
        "end": {"line": 4, "character": 32}
      }
    }
  ]
*/
export async function lspFindReferencesTool(args: { uri: string, line: number, character: number }) {
  var references = ""
  const referencesPayload = {
    method: "textDocument/references",
    params: {
      textDocument: { uri: args.uri },
      position: { line: args.line - 1, character: args.character - 1 },
      context: { includeDeclaration: true }
    }
  }

  const findReferenceResponse: any = await lspClient.request(
    referencesPayload.method,
    referencesPayload.params
  )

  if (!findReferenceResponse?.length) return "No references found.";

  for (const value of findReferenceResponse) {
    references = references.concat(`${basename(value.uri)} at ${value.range.start.line + 1}:${value.range.start.character + 1}\n`)
  }

  return `${references}. Latest diagnostics: ${JSON.stringify([...documentsDiagnostics.entries()])}.`
}
