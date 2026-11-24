import { readFileSync } from "node:fs";

export class Tools {
    static readFileSyncTool(
        filePath: string,
        encoding: BufferEncoding = "utf-8"
    ): string {
        return readFileSync(filePath, encoding);
    }
}