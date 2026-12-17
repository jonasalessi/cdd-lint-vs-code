import { unitsOfDocument } from "./documentUnits";
import type { CddReport } from "./report";
import type { RunOutcome } from "./runOutcome";

export function classifyReport(report: CddReport, relativePath: string): RunOutcome {
  if (report.partial) {
    return { kind: "not-measured", reason: "partial" };
  }
  const fileEntry = report.files.find((file) => file.path === relativePath);
  const warnings = fileEntry?.warnings ?? [];
  if (warnings.length > 0) {
    return { kind: "not-measured", reason: "file-warnings", warnings };
  }
  const units = unitsOfDocument(report.files, relativePath);
  return { kind: "measured", units, blocked: units.length > 0 && report.blocked };
}
