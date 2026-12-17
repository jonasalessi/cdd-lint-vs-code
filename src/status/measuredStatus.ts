import type { DocumentRecord } from "@app/analysis/documentRecord";
import type { CddUnit } from "@app/analysis/report";
import { information, type StatusText } from "./statusValues";

// The status of a measured file names its highest ICP.
export function measuredStatusOf(record: DocumentRecord): StatusText {
  const highestUnit = record.units.reduce<CddUnit | undefined>(
    (highest, unit) => (highest !== undefined && highest.total >= unit.total ? highest : unit),
    undefined,
  );
  return information(
    highestUnit === undefined
      ? "CDD: no code units"
      : `CDD: max ICP ${String(highestUnit.total)} / ${String(highestUnit.limit)}`,
  );
}
