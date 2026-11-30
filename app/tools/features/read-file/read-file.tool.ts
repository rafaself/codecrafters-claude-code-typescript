import { readFileSync } from "node:fs";

export function readFileSyncTool(args: {
  filePath: string;
  encoding?: BufferEncoding;
}) {
  return readFileSync(args.filePath, args.encoding ?? "utf-8");
}