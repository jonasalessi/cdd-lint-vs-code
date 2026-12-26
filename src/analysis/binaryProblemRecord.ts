import type { BinaryResolution } from "@app/binary/binaryResolution";
import type { AnalysisNotifications } from "./analysisNotifications";
import { recordOfState, type DocumentRecord } from "./documentRecord";

export type BinaryProblem = Exclude<BinaryResolution, { kind: "resolved" }>;

export function recordOfBinaryProblem(
  binary: BinaryProblem,
  notify: AnalysisNotifications,
): DocumentRecord {
  switch (binary.kind) {
    case "invalid-binary":
      notify.invalidBinary(binary.failureClass);
      return recordOfState(binary.kind);
    case "outdated-binary":
      notify.outdatedBinary(binary);
      return {
        ...recordOfState(binary.kind),
        detail: binary.versionToken,
        isConfiguredBinary: binary.isConfigured,
      };
    case "unsupported-binary":
      notify.unsupportedBinary(binary);
      return { ...recordOfState(binary.kind), detail: binary.versionToken };
    case "no-binary":
      notify.noBinary();
      return recordOfState(binary.kind);
  }
}
