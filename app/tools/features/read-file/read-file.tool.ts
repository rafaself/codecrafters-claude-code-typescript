import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { lspDocumentsVersions, lspOpenFile } from "../../../lsp";

export async function readFileSyncTool(args: {
  path: string;
  encoding?: BufferEncoding;
}): Promise<string> {
  const path = args.path;
  const uri = pathToFileURL(path).href;

  const content = readFileSync(path, args.encoding ?? "utf-8");

  if (!lspDocumentsVersions.has(uri)) {
    await lspOpenFile(path, content);
  }

  return content
    .split("\n")
    .map((line, index) => `${index + 1} | ${line}`)
    .join("\n");
}