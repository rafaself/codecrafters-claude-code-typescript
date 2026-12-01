import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function readFileSyncTool(args: {
  path: string;
  encoding?: BufferEncoding;
}) {
  const uri = pathToFileURL(args.path).href
  return readFileSync(uri, args.encoding ?? "utf-8");
}