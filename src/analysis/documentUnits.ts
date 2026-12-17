import type { CddFile, CddUnit } from "./report";

// A unit with code in the document. Its occurrences are only those in the document. A unit
// declared in another file, such as a Go type whose methods are in the document, has no line here.
export type DocumentUnit = CddUnit & { isDeclaredInDocument: boolean };

export function unitsOfDocument(files: readonly CddFile[], relativePath: string): DocumentUnit[] {
  return files
    .flatMap((file) => file.units)
    .filter((unit) => unit.files.includes(relativePath))
    .map((unit) => documentUnitOf(unit, relativePath));
}

function documentUnitOf(unit: CddUnit, relativePath: string): DocumentUnit {
  return {
    ...unit,
    occurrences: unit.occurrences?.filter((occurrence) => occurrence.path === relativePath),
    isDeclaredInDocument: unit.files[0] === relativePath,
  };
}
