import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { lspDocumentsVersions, lspOpenFile } from "../../../lsp";

export async function readFileSyncTool(args: {
  path: string;
  encoding?: BufferEncoding;
}) {
  const uri = pathToFileURL(args.path).href

  const hasVersion = lspDocumentsVersions.has(uri);
  if (!hasVersion) await lspOpenFile(uri);

  return readFileSync(uri, args.encoding ?? "utf-8");
}