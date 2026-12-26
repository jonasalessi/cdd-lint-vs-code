import type { ExecFileException } from "node:child_process";
import type { Problem } from "@app/problems/problem";
import { reportTooLarge, runTooLong } from "@app/problems/runProblems";

export const checkTimeLimitMs = 10_000;
// A report names its file at each counted construct. Node stops a process at 1 MiB by default.
export const reportSizeLimitBytes = 64 * 1024 * 1024;

const bufferExceededCode = "ERR_CHILD_PROCESS_STDIO_MAXBUFFER";

// Why a run was stopped, or undefined when the process ended by itself.
export function stopReasonOf(error: ExecFileException | null): Problem | undefined {
  if (error?.code === bufferExceededCode) {
    return reportTooLarge.of(reportSizeLimitBytes / 1024 / 1024);
  }
  return error?.killed === true ? runTooLong.of(checkTimeLimitMs / 1000) : undefined;
}
