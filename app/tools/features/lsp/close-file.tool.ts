import { pathToFileURL } from "node:url"
import { lspClient, lspDocumentsVersions } from "../../../lsp"

export async function lspCloseFileTool(args: { path: string }) {
  if (!lspClient) return "LSP not available.";
  const uri = pathToFileURL(args.path).href

  if (!lspDocumentsVersions.get(uri)) return `File \`${uri}\` could not be closed, because it has no version registered. Check if this file were opened before.`

  const closeNotificationPayload = {
    method: "textDocument/didClose",
    params: {
      textDocument: {
        uri,
      }
    }
  }

  const closeFileNotificationResponse = await lspClient.notify(
    closeNotificationPayload.method,
    closeNotificationPayload.params
  )

  lspDocumentsVersions.delete(uri)

  return JSON.stringify(closeFileNotificationResponse);
}