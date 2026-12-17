import type { DocumentUnit } from "./documentUnits";

// The units declared in the document whose line is in it. A stale record can hold a line that the
// document no longer has, and a unit declared in another file has a line of that file.
export function declaredUnitsOf(units: readonly DocumentUnit[], lineCount: number): DocumentUnit[] {
  return units.filter(
    (unit) => unit.isDeclaredInDocument && unit.line >= 1 && unit.line <= lineCount,
  );
}
