import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export class Tools {
    static readFileSyncTool(
        filePath: string,
        encoding: BufferEncoding = "utf-8"
    ): string {
        const absolutePath = resolve(process.cwd(), filePath)
        return readFileSync(absolutePath, encoding);
    }
}