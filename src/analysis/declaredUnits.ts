import type { DocumentUnit } from "./documentUnits";

// A stale record can hold a line that the document no longer has.
export function unitsWithLineIn(units: readonly DocumentUnit[], lineCount: number): DocumentUnit[] {
  return units.filter((unit) => unit.line >= 1 && unit.line <= lineCount);
}

export function declaredUnitsOf(units: readonly DocumentUnit[], lineCount: number): DocumentUnit[] {
  return unitsWithLineIn(units, lineCount).filter((unit) => unit.isDeclaredInDocument);
}
