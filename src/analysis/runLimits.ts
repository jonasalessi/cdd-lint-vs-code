import type { ExecFileException } from "node:child_process";

export const checkTimeLimitMs = 10_000;
// A report names its file at each counted construct. Node stops a process at 1 MiB by default.
export const reportSizeLimitBytes = 64 * 1024 * 1024;

const bufferExceededCode = "ERR_CHILD_PROCESS_STDIO_MAXBUFFER";

// Why a run was stopped, or undefined when the process ended by itself.
export function stopReasonOf(error: ExecFileException | null): string | undefined {
  if (error?.code === bufferExceededCode) {
    return `The report is larger than ${reportSizeLimitBytes / 1024 / 1024} MiB.`;
  }
  const seconds = checkTimeLimitMs / 1000;
  return error?.killed === true ? `The run took more than ${seconds} seconds.` : undefined;
}
