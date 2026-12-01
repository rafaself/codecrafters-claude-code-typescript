import { execSync } from "node:child_process";

export function bashCommandTool(args: { command: string }): string {
  try {
    return execSync(args.command, {
      encoding: "utf-8",
      timeout: 5000,
      cwd: process.cwd()
    })
  } catch (err) {
    throw (`Error when trying to execute the command: ${err}`)
  }
}