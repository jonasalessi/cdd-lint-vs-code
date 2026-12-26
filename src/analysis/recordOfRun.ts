import type { ResolvedBinary, UntestedVersion } from "@app/binary/binaryResolution";
import type { AnalysisDependencies } from "./analysisDependencies";
import { recordOfBinaryProblem, type BinaryProblem } from "./binaryProblemRecord";
import type { ClassifiedRun } from "./describeRun";
import { recordOfOutcome, recordOfProblem, type DocumentRecord } from "./documentRecord";
import { hasUnreadableReport } from "./unreadableReport";

export function recordOfRun(
  run: ClassifiedRun,
  binary: ResolvedBinary,
  dependencies: AnalysisDependencies,
): DocumentRecord {
  if (binary.untested === undefined || !hasUnreadableReport(run)) {
    return run.problem ? recordOfProblem(run.problem) : recordOfOutcome(run.outcome);
  }
  // The next analysis looks for a supported binary again. Another window can have installed one.
  dependencies.binaryResolver.clearCache("report-not-readable");
  return recordOfBinaryProblem(problemOf(binary.binaryPath, binary.untested), dependencies.notify);
}

function problemOf(binaryPath: string, untested: UntestedVersion): BinaryProblem {
  return untested.isConfigured
    ? { kind: "invalid-binary", failureClass: "unsupported-version" }
    : { kind: "unsupported-binary", binaryPath, versionToken: untested.versionToken };
}
