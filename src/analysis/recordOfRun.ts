import type { ResolvedBinary, UntestedVersion } from "@app/binary/binaryResolution";
import type { AnalysisDependencies } from "./analysisDependencies";
import { recordOfBinaryProblem, type BinaryProblem } from "./binaryProblemRecord";
import type { ClassifiedRun } from "./describeRun";
import { recordOfOutcome, type DocumentRecord } from "./documentRecord";

export function recordOfRun(
  run: ClassifiedRun,
  binary: ResolvedBinary,
  dependencies: AnalysisDependencies,
): DocumentRecord {
  if (binary.untested === undefined || !endedWithNoReadableReport(run)) {
    return recordOfOutcome(run.outcome);
  }
  // The next analysis looks for a supported binary again. Another window can have installed one.
  dependencies.binaryResolver.clearCache("report-not-readable");
  return recordOfBinaryProblem(problemOf(binary.binaryPath, binary.untested), dependencies.notify);
}

// A run that was stopped, or that did not start, has no exit code. It does not show that the
// report changed.
function endedWithNoReadableReport({ outcome, result }: ClassifiedRun): boolean {
  return outcome.kind === "failed" && result.exitCode !== null;
}

function problemOf(binaryPath: string, untested: UntestedVersion): BinaryProblem {
  return untested.isConfigured
    ? { kind: "invalid-binary", failureClass: "unsupported-version" }
    : { kind: "unsupported-binary", binaryPath, versionToken: untested.versionToken };
}
