import type { DocumentUnit } from "@app/analysis/documentUnits";
import type { CddUnit } from "@app/analysis/report";

// The kind of the one unit that holds the code of a file that belongs to no type.
export const outsideTypesKind = "outside_types";

// The score of a group, or of a type declared elsewhere, is not above its name, so the title names it.
export function scoreTitleOf(unit: DocumentUnit): string {
  if (!unit.isDeclaredInDocument) {
    const pointsHere = String(pointsInDocumentOf(unit));
    return `${nameOf(unit)} · ICP: ${ratioOf(unit)} · ${pointsHere} in this file`;
  }
  const score = `ICP: ${ratioOf(unit)}`;
  return unit.kind === outsideTypesKind ? `${nameOf(unit)} · ${score}` : score;
}

// The label of one function: its own points first, then the score of its unit.
export function shareTitleOf(unit: CddUnit, points: number): string {
  return `${String(points)} ICP here · ${nameOf(unit)}: ${ratioOf(unit)}`;
}

// A unit at its limit passes, so its marker is in the title and not a diagnostic.
function ratioOf(unit: CddUnit): string {
  const ratio = `${String(unit.total)} / ${String(unit.limit)}`;
  return unit.status === "at_limit" ? `${ratio} (at limit)` : ratio;
}

// cdd can give a name with its import path, such as `example.com/app/java.collector`.
function nameOf(unit: CddUnit): string {
  return unit.kind === outsideTypesKind
    ? "functions outside types"
    : unit.name.slice(unit.name.lastIndexOf(".") + 1);
}

function pointsInDocumentOf(unit: DocumentUnit): number {
  return (unit.occurrences ?? []).reduce((sum, { points }) => sum + points, 0);
}
