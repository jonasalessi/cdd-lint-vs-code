import type { Problem } from "@app/problems/problem";
import { logTextOf } from "@app/problems/problemText";
import type { RunOutcome } from "./runOutcome";
import { checkArguments, type CheckRequest, type RunResult } from "./runCddCheck";

export type FinishedRun = {
  request: CheckRequest;
  result: RunResult;
  outcome: RunOutcome;
};

export type ClassifiedRun = FinishedRun & { problem: Problem | undefined };

export function describeRun(run: ClassifiedRun): string {
  const { request, result, outcome } = run;
  const argumentList = JSON.stringify(checkArguments(request.relativePath));
  const exitCode = result.exitCode ?? "none";
  return (
    `Run ${request.binaryPath} ${argumentList} in ${request.configDir}: ` +
    `${result.durationMs} ms, exit code ${exitCode}, outcome ${outcome.kind}`
  );
}

// cdd writes its own errors on stderr in the same form, so the log does not repeat them.
export function describeRunProblem(run: ClassifiedRun): string | undefined {
  if (run.problem === undefined) {
    return undefined;
  }
  const stderr = run.result.stderr.trimEnd();
  const isInStderr = stderr.includes(`[${run.problem.code}]`);
  const stderrText = stderr === "" ? "" : `stderr of the run: ${stderr}`;
  return [isInStderr ? "" : logTextOf(run.problem), stderrText].filter(Boolean).join("\n");
}
