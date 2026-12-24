import type { DocumentUnit } from "@app/analysis/documentUnits";
import type { CddUnit } from "@app/analysis/report";
import { markedTitleOf, ratioOf } from "./limitMarks";

// The kind of the one unit that holds the code of a file that belongs to no type.
const outsideTypesKind = "outside_types";

// The kinds of the units that no measured file declares. `methods` holds the methods of a Go type
// whose declaring file cdd does not measure, such as an excluded or a generated one.
export const undeclaredKinds: readonly string[] = [outsideTypesKind, "methods"];

// The kind of a unit that is a whole file, as `units: go: file` asks.
const fileKind = "file";

// The score of a group, or of a type declared elsewhere, is not above its name, so the title names it.
export function scoreTitleOf(unit: DocumentUnit): string {
  return markedTitleOf(unit, unitTitleOf(unit));
}

// The label of one function: its own points first, then the score of its unit.
export function shareTitleOf(unit: CddUnit, points: number): string {
  const title = `${String(points)} ICP here · ${nameOf(unit)}: ${ratioOf(unit)}`;
  return markedTitleOf(unit, title);
}

function unitTitleOf(unit: DocumentUnit): string {
  if (!unit.isDeclaredInDocument) {
    const pointsHere = String(pointsInDocumentOf(unit));
    return `${nameOf(unit)} · ICP: ${ratioOf(unit)} · ${pointsHere} in this file`;
  }
  const score = `ICP: ${ratioOf(unit)}`;
  return undeclaredKinds.includes(unit.kind) ? `${nameOf(unit)} · ${score}` : score;
}

// cdd can give a name with its import path, such as `example.com/app/java.collector`. The name of
// a file unit is the path of its file, such as `order/discount.go`.
function nameOf(unit: CddUnit): string {
  if (unit.kind === outsideTypesKind) {
    return "functions outside types";
  }
  return unit.kind === fileKind ? textAfterLast("/", unit.name) : textAfterLast(".", unit.name);
}

function textAfterLast(separator: string, text: string): string {
  return text.slice(text.lastIndexOf(separator) + 1);
}

function pointsInDocumentOf(unit: DocumentUnit): number {
  return (unit.occurrences ?? []).reduce((sum, { points }) => sum + points, 0);
}
