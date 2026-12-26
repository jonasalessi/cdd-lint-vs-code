import type { Problem } from "@app/problems/problem";
import type { RunOutcome } from "./runOutcome";
import type { DocumentUnit } from "./documentUnits";

export type RecordState =
  | "measured"
  | "not-applicable"
  | "warning"
  | "error"
  | "no-config"
  | "no-binary"
  | "invalid-binary"
  | "outdated-binary"
  | "unsupported-binary"
  | "output-file-configured"
  | "unsupported-path";

export type DocumentRecord = {
  state: RecordState;
  detail?: string;
  // Why the analysis failed, for the state error.
  problem?: Problem;
  // True when the outdated binary comes from cdd.binaryPath.
  isConfiguredBinary?: boolean;
  units: DocumentUnit[];
  blocked: boolean;
  isStale: boolean;
};

export function recordOfState(state: RecordState): DocumentRecord {
  return { state, units: [], blocked: false, isStale: false };
}

export function recordOfProblem(problem: Problem): DocumentRecord {
  return { ...recordOfState("error"), problem };
}

export function recordOfOutcome(outcome: RunOutcome): DocumentRecord {
  switch (outcome.kind) {
    case "measured":
      return { ...recordOfState("measured"), units: outcome.units, blocked: outcome.blocked };
    case "not-applicable":
      return recordOfState("not-applicable");
    case "not-measured":
      return recordOfNotMeasured(outcome);
    default:
      return recordOfState("error");
  }
}

function recordOfNotMeasured(outcome: RunOutcome & { kind: "not-measured" }): DocumentRecord {
  return outcome.reason === "file-warnings"
    ? { ...recordOfState("warning"), detail: outcome.warnings[0] }
    : recordOfState("error");
}
