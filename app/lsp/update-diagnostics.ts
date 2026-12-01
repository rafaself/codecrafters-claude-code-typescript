import {
  documentsDiagnostics,
  lspDocumentsVersions,
  type Diagnostic
} from ".";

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

async function updateLSPDiagnostics(
  timeoutMs = 0
): Promise<void> {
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
  return Object.fromEntries(documentsDiagnostics);
}