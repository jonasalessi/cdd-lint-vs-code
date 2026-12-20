import { describe, expect, it } from "vitest";
import { unitsOfDocument } from "./documentUnits";
import type { CddFile, CddOccurrence, CddUnit } from "./report";

const typePath = "pkg/collector.go";
const methodsPath = "pkg/references.go";

function occurrenceIn(path: string, line: number): CddOccurrence {
  return { item: "loop", path, line, col: 2, end_line: line, end_col: 5, count: 1, points: 1 };
}

function unitOf(name: string, fields: Partial<CddUnit> = {}): CddUnit {
  return {
    name,
    kind: "struct",
    files: [typePath],
    line: 10,
    col: 6,
    side: "production",
    limit: 7,
    total: 2,
    status: "ok",
    items: [],
    ...fields,
  };
}

const spanningUnit = unitOf("collector", {
  files: [typePath, methodsPath],
  occurrences: [occurrenceIn(typePath, 12), occurrenceIn(methodsPath, 30)],
});
const typeOnlyUnit = unitOf("visitor", { occurrences: [occurrenceIn(typePath, 40)] });
const methodsFileUnit = unitOf("dottedName", { files: [methodsPath], line: 54 });

const files: CddFile[] = [
  { path: typePath, language: "go", units: [spanningUnit, typeOnlyUnit] },
  { path: methodsPath, language: "go", units: [methodsFileUnit] },
];

describe("unitsOfDocument", () => {
  it("gives the units declared in the document, first in report order", () => {
    const units = unitsOfDocument(files, typePath);

    expect(units.map((unit) => [unit.name, unit.isDeclaredInDocument])).toEqual([
      ["collector", true],
      ["visitor", true],
    ]);
  });

  it("gives a unit declared in another file when it has code in the document", () => {
    const units = unitsOfDocument(files, methodsPath);

    expect(units.map((unit) => [unit.name, unit.isDeclaredInDocument])).toEqual([
      ["collector", false],
      ["dottedName", true],
    ]);
  });

  it("keeps only the occurrences in the document", () => {
    const [collector] = unitsOfDocument(files, methodsPath);

    expect(collector?.occurrences).toEqual([occurrenceIn(methodsPath, 30)]);
  });

  it("keeps the whole unit score, also from the other files", () => {
    const [collector] = unitsOfDocument(files, methodsPath);

    expect(collector).toMatchObject({ total: 2, limit: 7, status: "ok" });
  });

  it("keeps the declaration line of a unit declared in the document", () => {
    const [collector] = unitsOfDocument(files, typePath);

    expect(collector?.line).toBe(10);
  });

  it("gives a unit declared elsewhere the first line that adds a point in the document", () => {
    const occurrences = [
      occurrenceIn(typePath, 2),
      { ...occurrenceIn(methodsPath, 20), points: 0 },
      occurrenceIn(methodsPath, 41),
      occurrenceIn(methodsPath, 30),
    ];
    const unit = unitOf("collector", { files: [typePath, methodsPath], occurrences });

    const [collector] = unitsOfDocument(
      [{ path: typePath, language: "go", units: [unit] }],
      methodsPath,
    );

    expect(collector?.line).toBe(30);
  });

  it("leaves the occurrences absent when the run has no --explain", () => {
    const plainFile: CddFile = { path: typePath, language: "go", units: [unitOf("plain")] };

    const [unit] = unitsOfDocument([plainFile], typePath);

    expect(unit?.occurrences).toBeUndefined();
  });

  it("gives no unit for a document that no unit has code in", () => {
    expect(unitsOfDocument(files, "pkg/other.go")).toEqual([]);
  });
});
