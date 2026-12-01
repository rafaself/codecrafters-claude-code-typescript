export enum Severity {
  Error = 1,
  Warning,
  Information,
  Hint
}

export interface Diagnostic {
  range: {
    start: { line: number, character: number },
    end: { line: number, character: number }
  },
  message: string,
  severity?: Severity,
  code?: number | string;
  source?: string;
}