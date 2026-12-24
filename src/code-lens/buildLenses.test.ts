import { describe, expect, it } from "vitest";
import type { DocumentRecord } from "@app/analysis/documentRecord";
import type { DocumentUnit } from "@app/analysis/documentUnits";
import type { CddOccurrence } from "@app/analysis/report";
import { documentUnitOf as unitOf, violationOf } from "@app/analysis/unitFixtures";
import { buildLenses } from "./buildLenses";
import type { UnitLens } from "./unitLenses";

function recordOf(units: DocumentUnit[], fields: Partial<DocumentRecord> = {}): DocumentRecord {
  return { state: "measured", units, blocked: false, isStale: false, ...fields };
}

// The lines do not matter: the unit of these tests has no function labels.
const document = { languageId: "typescript", lineTextAt: () => "" };

function lensesOf(record: DocumentRecord | undefined, lineCount = 10): UnitLens[] {
  return buildLenses({
    record,
    lineCount,
    ...document,
    showCodeLens: true,
    areDetailsShown: false,
  });
}

function onlyLensOf(record: DocumentRecord): UnitLens {
  const lenses = lensesOf(record);
  expect(lenses).toHaveLength(1);
  return lenses[0] as UnitLens;
}

function pointOnLine(line: number): CddOccurrence {
  return {
    item: "conditional_branch",
    path: "a.go",
    line,
    col: 1,
    end_line: line,
    end_col: 2,
    count: 1,
    points: 1,
  };
}

describe("buildLenses", () => {
  it("gives one lens for each unit, on the 0-based line of the unit", () => {
    const record = recordOf([unitOf({ line: 1 }), unitOf({ line: 7, name: "isPaid" })]);

    expect(lensesOf(record).map((lens) => lens.line)).toEqual([0, 6]);
  });

  it("formats the score title as ICP: <total> / <limit>", () => {
    expect(onlyLensOf(recordOf([unitOf({ total: 4, limit: 10 })])).scoreTitle).toBe("ICP: 4 / 10");
  });

  it("marks a unit at its limit in the score title", () => {
    const lens = onlyLensOf(recordOf([unitOf({ total: 10, limit: 10, status: "at_limit" })]));

    expect(lens.scoreTitle).toBe("ICP: 10 / 10 (at limit)");
  });

  it("marks a unit over its limit in the score title", () => {
    const lens = onlyLensOf(recordOf([violationOf({ total: 12 })]));

    expect(lens.scoreTitle).toBe("$(warning) ICP: 12 / 10 (over by 2)");
  });

  it("starts the tooltip with the kind, the name and the score", () => {
    const lens = onlyLensOf(recordOf([unitOf({ kind: "func", name: "isPaid", total: 2 })]));

    expect(lens.tooltipLines).toEqual(["func isPaid", "ICP 2 of limit 10"]);
  });

  it("adds the excess line only when the unit is a violation", () => {
    const lens = onlyLensOf(recordOf([violationOf({ total: 12, limit: 10 })]));

    expect(lens.tooltipLines).toEqual(["class Order", "ICP 12 of limit 10", "Over the limit by 2"]);
  });

  it("adds the at limit line when the unit is at its limit", () => {
    const lens = onlyLensOf(recordOf([unitOf({ total: 10, limit: 10, status: "at_limit" })]));

    expect(lens.tooltipLines).toEqual([
      "class Order",
      "ICP 10 of limit 10",
      "At the limit: one more point makes a violation.",
    ]);
  });

  it("adds one line for each item with a count greater than 0", () => {
    const items = [
      { id: "conditional_branch", count: 3, points: 1, subtotal: 3 },
      { id: "loop", count: 0, points: 1, subtotal: 0 },
      { id: "optional_chaining", count: 2, points: 0, subtotal: 0 },
    ];

    const lens = onlyLensOf(recordOf([unitOf({ items })]));

    expect(lens.tooltipLines.slice(2)).toEqual([
      "conditional_branch: 3 (3)",
      "optional_chaining: 2 (0)",
    ]);
  });

  it("ends the tooltip with the unsaved changes line only when the record is stale", () => {
    const items = [{ id: "loop", count: 4, points: 1, subtotal: 4 }];

    const lens = onlyLensOf(recordOf([unitOf({ items })], { isStale: true }));

    expect(lens.tooltipLines).toEqual([
      "class Order",
      "ICP 4 of limit 10",
      "loop: 4 (4)",
      "Unsaved changes: the score is from the last saved version.",
    ]);
  });

  it("puts all tooltip lines in the order of the plan", () => {
    const unit = violationOf({
      total: 11,
      items: [{ id: "loop", count: 1, points: 11, subtotal: 11 }],
    });

    expect(onlyLensOf(recordOf([unit], { isStale: true })).tooltipLines).toEqual([
      "class Order",
      "ICP 11 of limit 10",
      "Over the limit by 1",
      "loop: 1 (11)",
      "Unsaved changes: the score is from the last saved version.",
    ]);
  });

  it("skips a unit declared elsewhere that adds no point in the document", () => {
    const units = [unitOf({ line: 0, isDeclaredInDocument: false }), unitOf()];

    expect(lensesOf(recordOf(units))).toHaveLength(1);
  });

  it("gives no lenses for zero units", () => {
    expect(lensesOf(recordOf([]))).toEqual([]);
  });

  it("gives no lenses for a document that has no record", () => {
    expect(lensesOf(undefined)).toEqual([]);
  });

  it("skips a unit whose line is not in the document", () => {
    const units = [
      unitOf({ line: 0, name: "BeforeFirstLine" }),
      unitOf({ line: 3, name: "LastLine" }),
      unitOf({ line: 4, name: "AfterLastLine" }),
    ];

    const lenses = lensesOf(recordOf(units), 3);

    expect(lenses.map((lens) => lens.tooltipLines[0])).toEqual(["class LastLine"]);
  });

  it("skips a unit whose ICP is 0", () => {
    const units = [
      unitOf({ line: 1, name: "Empty", total: 0 }),
      unitOf({ line: 2, name: "Order" }),
    ];

    expect(lensesOf(recordOf(units)).map((lens) => lens.tooltipLines[0])).toEqual(["class Order"]);
  });

  it("gives no lenses when cdd.showCodeLens is false", () => {
    const record = recordOf([unitOf()]);
    const source = { record, lineCount: 10, ...document, areDetailsShown: false };

    expect(buildLenses({ ...source, showCodeLens: false })).toEqual([]);
    expect(buildLenses({ ...source, showCodeLens: true })).toHaveLength(1);
  });

  it("names the toggle by the state of the ICP details", () => {
    const record = recordOf([unitOf()]);
    const source = { record, lineCount: 10, ...document, showCodeLens: true };

    expect(buildLenses({ ...source, areDetailsShown: false })[0]?.toggleTitle).toBe(
      "Show ICP Details",
    );
    expect(buildLenses({ ...source, areDetailsShown: true })[0]?.toggleTitle).toBe(
      "Hide ICP Details",
    );
  });

  it("reads each line of a Go document once for all of its units", () => {
    const lines = ["func a() {", "\tif ok {", "}", "func b() {", "\tif ok {", "}"];
    const reads = { count: 0 };
    const units = [
      unitOf({ line: 1, name: "a", total: 1, occurrences: [pointOnLine(2)] }),
      unitOf({ line: 4, name: "b", total: 1, occurrences: [pointOnLine(5)] }),
    ];

    buildLenses({
      record: recordOf(units),
      languageId: "go",
      lineCount: lines.length,
      lineTextAt: (line) => {
        reads.count += 1;
        return lines[line] ?? "";
      },
      showCodeLens: true,
      areDetailsShown: false,
    });

    expect(reads.count).toBe(5);
  });

  it("labels the Go functions around the raw strings that hold declarations", () => {
    const lines = [
      "package order",
      "",
      "func first(ok bool) string {",
      "\ttext := `",
      "type Query {",
      "`",
      "\tif ok {",
      "\t\treturn text",
      "\t}",
      '\treturn ""',
      "}",
      "",
      "func second(ok bool) string {",
      "\ttext := `",
      "func inner() {",
      "`",
      "\tif ok {",
      "\t\treturn text",
      "\t}",
      '\treturn ""',
      "}",
    ];
    const occurrences = [pointOnLine(7), pointOnLine(17)];
    const unit = unitOf({ kind: "outside_types", line: 3, total: 2, limit: 7, occurrences });

    const lenses = buildLenses({
      record: recordOf([unit]),
      languageId: "go",
      lineCount: lines.length,
      lineTextAt: (line) => lines[line] ?? "",
      showCodeLens: true,
      areDetailsShown: false,
    });

    expect(lenses.map(({ line, scoreTitle }) => [line, scoreTitle])).toEqual([
      [2, "1 ICP here · functions outside types: 2 / 7"],
      [12, "1 ICP here · functions outside types: 2 / 7"],
    ]);
  });
});
