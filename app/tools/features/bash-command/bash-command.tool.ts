import { spawnSync } from "node:child_process";

export function bashCommandTool(
  { command }: { command: string }
): string {
  const result = spawnSync(command, {
    shell: true,
    encoding: "utf8",
    cwd: process.cwd(),
    timeout: 10_000
  });

  return JSON.stringify({
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    exitCode: result.status,
    error: result.error?.message
  });
}