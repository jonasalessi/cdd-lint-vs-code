import type { ContentChange, TextPosition } from "./contentChange";
import type { DocumentUnit } from "./documentUnits";
import { shiftedLine } from "./shiftedLine";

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
  return units.flatMap((unit) => {
    const bufferLine = shiftedLine(unit.line - 1, change);
    return bufferLine === undefined ? [] : [{ ...unit, line: bufferLine + 1 }];
  });
}
