import { firstScoredLineOf } from "./firstScoredLine";
import type { CddFile, CddUnit } from "./report";

// A unit with code in the document. Its occurrences are only those in the document. The line of a
// unit declared in another file, such as a Go type whose methods are in the document, is the first
// line of the document that adds a point, or 0 when no line does.
export type DocumentUnit = CddUnit & { isDeclaredInDocument: boolean };

export function unitsOfDocument(files: readonly CddFile[], relativePath: string): DocumentUnit[] {
  return files
    .flatMap((file) => file.units)
    .filter((unit) => unit.files.includes(relativePath))
    .map((unit) => documentUnitOf(unit, relativePath));
}

function documentUnitOf(unit: CddUnit, relativePath: string): DocumentUnit {
  const occurrences = unit.occurrences?.filter((occurrence) => occurrence.path === relativePath);
  const isDeclaredInDocument = unit.files[0] === relativePath;
  const line = isDeclaredInDocument ? unit.line : firstScoredLineOf(occurrences ?? []);
  return { ...unit, occurrences, isDeclaredInDocument, line };
}
