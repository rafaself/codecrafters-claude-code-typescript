import {
  documentsDiagnostics,
  lspDocumentsVersions,
  type Diagnostic
} from ".";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { lspClient } from "./lsp-client";

let notificationCursor = 0;

interface NotificationsResponse {
  cursor: number;
  notifications: {
    method: string;
    params: {
      uri: string;
      version?: number;
      diagnostics: Diagnostic[];
    };
  }[];
}



export function formatLSPDiagnostics(
  diagnostics: Record<string, Diagnostic[]>
): string {
  const entries = Object.entries(diagnostics)
    .filter(([, issues]) => issues.length > 0);

  if (entries.length === 0) return "";

  const formatted = entries.map(([uri, issues]) => {
    const filename = basename(fileURLToPath(uri));

    const messages = issues.map(({ range, message }) => {
      const line = range.start.line + 1;
      const character = range.start.character + 1;

      return `  [Line ${line}:${character}] ${message}`;
    });

    return `${filename}:\n${messages.join("\n")}`;
  });

  return `\n<new-diagnostics>The following new diagnostic issues were detected:\n\n${formatted.join("\n\n")}</new-diagnostics>`;
}

async function updateLSPDiagnostics(
  timeoutMs = 0
): Promise<void> {
  if (!lspClient) return;

  const response = await lspClient.notifications(
    notificationCursor,
    timeoutMs
  ) as NotificationsResponse;

  for (const notification of response.notifications ?? []) {
    if (
      notification.method !== "textDocument/publishDiagnostics"
    ) continue;

    const { uri, version, diagnostics } = notification.params;

    const currentVersion = lspDocumentsVersions.get(uri);

    if (
      version !== undefined &&
      currentVersion !== undefined &&
      version !== currentVersion
    ) continue;

    if (diagnostics.length === 0) {
      documentsDiagnostics.delete(uri);
    } else {
      documentsDiagnostics.set(uri, diagnostics);
    }
  }

  notificationCursor = response.cursor;
}

export async function getLSPDiagnostics(timeoutMs = 0) {
  await updateLSPDiagnostics(timeoutMs);
  return formatLSPDiagnostics(Object.fromEntries(documentsDiagnostics));
}