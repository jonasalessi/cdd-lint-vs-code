import type { Problem } from "@app/problems/problem";
import {
  binaryNotStarted,
  configTimeoutReached,
  noReadableResult,
} from "@app/problems/runProblems";
import type { FinishedRun } from "./describeRun";
import { problemOfFailure } from "./problemOfFailure";
import type { RunResult } from "./runCddCheck";
import { parseFailure } from "./runFailure";

// Why a run gave no scores, or undefined for a run that has no problem.
export function problemOfRun({ request, result, outcome }: FinishedRun): Problem | undefined {
  switch (outcome.kind) {
    case "not-measured":
      return outcome.reason === "partial"
        ? configTimeoutReached.of(request.relativePath)
        : undefined;
    case "failed":
    case "config-error":
      return result.stopReason ?? problemOfEndedRun(request.binaryPath, result);
    default:
      return undefined;
  }
}

function problemOfEndedRun(binaryPath: string, result: RunResult): Problem {
  if (result.startError !== undefined) {
    return binaryNotStarted.of(binaryPath, result.startError.message);
  }
  const failure = parseFailure(result.stdout);
  return failure === undefined ? noReadableResult.of(result.exitCode) : problemOfFailure(failure);
}
