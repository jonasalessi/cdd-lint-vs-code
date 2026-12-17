import type { BinaryResolution } from "@app/binary/BinaryLocator";
import type { AnalysisNotifications } from "./analysisDependencies";
import { recordOfState, type DocumentRecord } from "./documentRecord";

export type BinaryProblem = Exclude<BinaryResolution, { kind: "resolved" }>;

export function recordOfBinaryProblem(
  binary: BinaryProblem,
  notify: AnalysisNotifications,
): DocumentRecord {
  if (binary.kind === "invalid-binary") {
    notify.invalidBinary(binary.failureClass);
  } else {
    notify.noBinary();
  }
  return recordOfState(binary.kind);
}
