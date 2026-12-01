import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { lspDocumentsVersions, lspOpenFile } from "../../../lsp";

export async function readFileSyncTool(args: {
  path: string;
  encoding?: BufferEncoding;
}) {
  const path = args.path;
  const uri = pathToFileURL(path).href

  const hasVersion = lspDocumentsVersions.has(uri);
  if (!hasVersion) {
    await lspOpenFile(path);
  }

  return readFileSync(path, args.encoding ?? "utf-8");
}