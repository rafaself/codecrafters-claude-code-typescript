import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { lspDocumentsVersions } from ".";
import { lspClient } from "./lsp-client";
import { updateLSPDiagnostics } from "./update-diagnostics";

export async function lspOpenFile(path: string, content?: string) {
  const uri = pathToFileURL(path).href;

  if (!lspDocumentsVersions.get(uri)) {
    const initialVersion = 1;
    const fileContent = content ? content : readFileSync(path, "utf-8");
    const didOpenPayload = {
      method: "textDocument/didOpen",
      params: {
        textDocument: {
          uri,
          languageId: "python",
          version: initialVersion,
          text: fileContent
        }
      }
    }

    lspDocumentsVersions.set(uri, initialVersion)

    await lspClient.notify(
      didOpenPayload.method,
      didOpenPayload.params
    )
  }
}