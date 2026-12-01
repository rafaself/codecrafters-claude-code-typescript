import type { Diagnostic } from "./contracts";
export type { Diagnostic } from "./contracts";
export type { Severity } from "./contracts";

export { lspOpenFile } from "./open-file.lsp"
export { lspClient } from "./lsp-client"


export const lspDocumentsVersions = new Map<string, number>();
export const documentsDiagnostics = new Map<string, Diagnostic[]>();
export interface Position {
  line: number;
  character: number;
}

export interface Range {
  start: Position;
  end: Position;
}

export interface Location {
  uri: string;
  range: Range;
}