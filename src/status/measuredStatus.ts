import type { DocumentRecord } from "@app/analysis/documentRecord";
import type { DocumentUnit } from "@app/analysis/documentUnits";
import { information, type StatusText } from "./statusValues";

// The status of a measured file names the highest ICP of the units declared in it.
export function measuredStatusOf(record: DocumentRecord): StatusText {
  const highestUnit = highestDeclaredUnitOf(record.units);
  return information(
    highestUnit === undefined
      ? "CDD: no code units"
      : `CDD: max ICP ${String(highestUnit.total)} / ${String(highestUnit.limit)}`,
  );
}

function highestDeclaredUnitOf(units: readonly DocumentUnit[]): DocumentUnit | undefined {
  return units
    .filter((unit) => unit.isDeclaredInDocument)
    .reduce<DocumentUnit | undefined>(
      (highest, unit) => (highest !== undefined && highest.total >= unit.total ? highest : unit),
      undefined,
    );
}
