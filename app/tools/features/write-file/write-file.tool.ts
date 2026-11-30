import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { documentsDiagnostics, lspClient, lspDocumentsVersions, type Diagnostic } from "../../../lsp";

export async function writeFileSyncTool(args: { path: string, content: string, encoding?: BufferEncoding }) {
  const { path, content, encoding = 'utf-8' } = args;
  const uri = pathToFileURL(path).href;

  writeFileSync(path, content, encoding)

  if (lspClient) {
    const currentVersion = lspDocumentsVersions.get(uri);

    if (currentVersion === undefined) {
      const initialVersion = 1;

      await lspClient.notify("textDocument/didOpen", {
        textDocument: {
          uri,
          languageId: "python",
          version: initialVersion,
          text: content
        }
      });

      lspDocumentsVersions.set(uri, initialVersion);
    } else {
      const newVersion = currentVersion + 1;

      await lspClient.notify("textDocument/didChange", {
        textDocument: {
          uri,
          version: newVersion
        },
        contentChanges: [{ text: content }]
      });

      lspDocumentsVersions.set(uri, newVersion);
    }

    const notificationsResponse: any = await lspClient.notifications();

    for (const notification of notificationsResponse.notifications ?? []) {
      if (notification.method !== "textDocument/publishDiagnostics") continue;

      const { uri, version, diagnostics } = notification.params;
      const currentVersion = lspDocumentsVersions.get(uri);

      if (
        version !== undefined &&
        currentVersion !== undefined &&
        version !== currentVersion
      ) continue;

      documentsDiagnostics.set(
        uri,
        diagnostics.map((diagnostic: Diagnostic) => ({
          message: diagnostic.message,
          severity: diagnostic.severity,
          line: diagnostic.range.start.line - 1,
          character: diagnostic.range.start.character - 1
        }))
      );
    }
  }
}