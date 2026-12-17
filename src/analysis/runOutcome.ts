import type { DocumentUnit } from "./documentUnits";

export type RunOutcome =
  | { kind: "measured"; units: DocumentUnit[]; blocked: boolean }
  | { kind: "not-measured"; reason: "partial" }
  | { kind: "not-measured"; reason: "file-warnings"; warnings: string[] }
  | { kind: "not-applicable" }
  | { kind: "config-error" }
  | { kind: "failed" };
