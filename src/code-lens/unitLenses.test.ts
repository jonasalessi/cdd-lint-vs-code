import { describe, expect, it } from "vitest";
import type { DocumentUnit } from "@app/analysis/documentUnits";
import type { CddOccurrence } from "@app/analysis/report";
import { documentUnitOf } from "@app/analysis/unitFixtures";
import { goFunctionLinesOf } from "./goFunctionLine";
import { lensesOfUnit, type DocumentView, type UnitLens } from "./unitLenses";

const lines = [
  "type Order struct {}",
  "",
  "func discount(total int) int {",
  "\tif total > 100 {",
  "}",
  "",
  "func (o Order) Total() int {",
  "\tfor range o.items {",
  "\t\tif ok {",
  "}",
];

const view: DocumentView = {
  languageId: "go",
  lineCount: lines.length,
  functionLineAt: goFunctionLinesOf((line) => lines[line] ?? ""),
  isStale: false,
  toggleTitle: "Show ICP Details",
};

function pointsOnLine(line: number): CddOccurrence {
  return {
    item: "loop",
    path: "a.go",
    line,
    col: 1,
    end_line: line,
    end_col: 2,
    count: 1,
    points: 1,
  };
}

const group = documentUnitOf({
  kind: "outside_types",
  line: 3,
  total: 2,
  occurrences: [pointsOnLine(4), pointsOnLine(8)],
});

const elsewhere = documentUnitOf({
  name: "example.com/shop.Order",
  kind: "struct",
  line: 8,
  total: 9,
  isDeclaredInDocument: false,
  occurrences: [pointsOnLine(8), pointsOnLine(9)],
});

const typeNotMeasured = documentUnitOf({
  name: "example.com/shop.Order",
  kind: "methods",
  line: 3,
  total: 2,
  occurrences: [pointsOnLine(4), pointsOnLine(8)],
});

function labelsOf(unit: DocumentUnit, fields: Partial<DocumentView> = {}) {
  return lensesOfUnit(unit, { ...view, ...fields }).map(
    ({ line, scoreTitle, toggleTitle }: UnitLens) => [line, scoreTitle, toggleTitle],
  );
}

describe("lensesOfUnit", () => {
  it("gives each function of a group a label, and the toggle only to the first", () => {
    expect(labelsOf(group)).toEqual([
      [2, "1 ICP here · functions outside types: 2 / 10", "Show ICP Details"],
      [6, "1 ICP here · functions outside types: 2 / 10", undefined],
    ]);
  });

  it("gives each method of a type declared elsewhere a label with its own points", () => {
    expect(labelsOf(elsewhere)).toEqual([[6, "2 ICP here · Order: 9 / 10", "Show ICP Details"]]);
  });

  it("gives only the methods a label when no measured file declares their type", () => {
    expect(labelsOf(typeNotMeasured)).toEqual([
      [2, "1 ICP here · Order: 2 / 10", "Show ICP Details"],
      [6, "1 ICP here · Order: 2 / 10", undefined],
    ]);
  });

  it("names the type that no measured file declares when no method here holds its points", () => {
    expect(labelsOf({ ...typeNotMeasured, occurrences: [] })).toEqual([
      [2, "Order · ICP: 2 / 10", "Show ICP Details"],
    ]);
  });

  it("keeps the score of a type declared in the document, and repeats it on its methods", () => {
    const declared = documentUnitOf({
      kind: "struct",
      line: 1,
      occurrences: [pointsOnLine(1), pointsOnLine(8)],
    });

    expect(labelsOf(declared)).toEqual([
      [0, "ICP: 4 / 10", "Show ICP Details"],
      [6, "1 ICP here · Order: 4 / 10", undefined],
    ]);
  });

  it("gives one label to a unit of another language", () => {
    expect(labelsOf(group, { languageId: "typescript" })).toEqual([
      [2, "functions outside types · ICP: 2 / 10", "Show ICP Details"],
    ]);
  });

  it("gives a group one label when no function holds its points", () => {
    const variables = { ...group, line: 1, occurrences: [pointsOnLine(1)] };

    expect(labelsOf(variables)).toEqual([
      [0, "functions outside types · ICP: 2 / 10", "Show ICP Details"],
    ]);
  });

  it("leaves out an occurrence on a line that the document does not have", () => {
    expect(labelsOf(group, { lineCount: 5 })).toHaveLength(1);
  });
});
