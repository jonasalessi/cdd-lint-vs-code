import type { ContentChange } from "./contentChange";
import type { DocumentUnit } from "./documentUnits";
import { firstScoredLineOf } from "./firstScoredLine";
import { lineAfter } from "./shiftOccurrences";
import { fileKind, undeclaredKinds } from "./unitKinds";

// The unit has its occurrences after the change and its line before it. The line of a unit declared
// elsewhere follows its points, so it outlives a removed line. The result undefined means that the
// change removed the unit.
export function shiftedUnitLine(unit: DocumentUnit, change: ContentChange): number | undefined {
  const firstScoredLine = firstScoredLineOf(unit.occurrences ?? []);
  if (!unit.isDeclaredInDocument) {
    return firstScoredLine;
  }
  return lineAfter(unit.line, change) ?? lineWithoutDeclaration(unit.kind, firstScoredLine);
}

// A type ends with its declaration. A whole file has none and always starts on line 1. The other units
// have none either, so they last while a line adds points.
function lineWithoutDeclaration(kind: string, firstScoredLine: number): number | undefined {
  if (kind === fileKind) {
    return 1;
  }
  if (firstScoredLine === 0) {
    return undefined;
  }
  return undeclaredKinds.includes(kind) ? firstScoredLine : undefined;
}
