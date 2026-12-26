import type { ExecFileException } from "node:child_process";

const nodeErrorCodePrefix = "ERR_";

export function exitCodeOf(error: ExecFileException | null): number | null {
  if (error === null) {
    return 0;
  }
  return typeof error.code === "number" ? error.code : null;
}

// Node sets a system error code (ENOENT, EACCES) only when the process did not start.
export function startErrorOf(error: ExecFileException | null): NodeJS.ErrnoException | undefined {
  const code = error?.code;
  const isStartError = typeof code === "string" && !code.startsWith(nodeErrorCodePrefix);
  return isStartError ? (error as NodeJS.ErrnoException) : undefined;
}
