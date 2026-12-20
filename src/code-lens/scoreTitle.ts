import type { DocumentUnit } from "@app/analysis/documentUnits";
import type { CddUnit } from "@app/analysis/report";

// The kind of the one unit that holds the code of a file that belongs to no type.
const outsideTypesKind = "outside_types";

// The score of a group, or of a type declared elsewhere, is not above its name, so the title names it.
export function scoreTitleOf(unit: DocumentUnit): string {
  if (!unit.isDeclaredInDocument) {
    const pointsHere = String(pointsInDocumentOf(unit));
    return `${shortNameOf(unit)} · ${scoreOf(unit)} · ${pointsHere} in this file`;
  }
  const isGroup = unit.kind === outsideTypesKind;
  return isGroup ? `functions outside types · ${scoreOf(unit)}` : scoreOf(unit);
}

// A unit at its limit passes, so its marker is in the title and not a diagnostic.
function scoreOf(unit: CddUnit): string {
  const score = `ICP: ${String(unit.total)} / ${String(unit.limit)}`;
  return unit.status === "at_limit" ? `${score} (at limit)` : score;
}

// cdd can give a name with its import path, such as `example.com/app/java.collector`.
function shortNameOf(unit: CddUnit): string {
  return unit.name.slice(unit.name.lastIndexOf(".") + 1);
}

function pointsInDocumentOf(unit: DocumentUnit): number {
  return (unit.occurrences ?? []).reduce((sum, { points }) => sum + points, 0);
}
