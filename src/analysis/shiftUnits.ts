import type { ContentChange, TextPosition } from "./contentChange";
import type { DocumentUnit } from "./documentUnits";
import { shiftedUnitLine } from "./shiftedUnitLine";
import { shiftOccurrences } from "./shiftOccurrences";

export function shiftUnits(
  units: readonly DocumentUnit[],
  changes: readonly ContentChange[],
): DocumentUnit[] {
  return fromLastToFirst(changes).reduce(applyChange, [...units]);
}

function fromLastToFirst(changes: readonly ContentChange[]): ContentChange[] {
  return [...changes].sort((first, second) => comparePositions(second.start, first.start));
}

function comparePositions(first: TextPosition, second: TextPosition): number {
  return first.line - second.line || first.character - second.character;
}

function applyChange(units: DocumentUnit[], change: ContentChange): DocumentUnit[] {
  return units.flatMap((unit) => shiftedUnit(unit, change));
}

function shiftedUnit(unit: DocumentUnit, change: ContentChange): DocumentUnit[] {
  const occurrences = unit.occurrences && shiftOccurrences(unit.occurrences, change);
  const line = shiftedUnitLine({ ...unit, occurrences }, change);
  return line === undefined ? [] : [{ ...unit, line, occurrences }];
}
