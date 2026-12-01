import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { lspDocumentsVersions, lspOpenFile } from "../../../lsp";

export async function readFileSyncTool(args: {
  file_path: string;
  encoding?: BufferEncoding;
}): Promise<string> {
  const path = args.file_path;
  const uri = pathToFileURL(path).href;

  const content = readFileSync(path, args.encoding ?? "utf-8");

  if (!lspDocumentsVersions.has(uri)) {
    await lspOpenFile(path, content);
  }

  return content;
}