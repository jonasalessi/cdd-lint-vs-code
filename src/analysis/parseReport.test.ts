import { describe, expect, it } from "vitest";
import { parseReport } from "./parseReport";

type JsonObject = Record<string, unknown>;

function validUnit(): JsonObject {
  return {
    name: "Order",
    kind: "class",
    line: 1,
    col: 8,
    files: ["src/order.ts", "src/order.extra.ts"],
    side: "production",
    total: 11,
    limit: 10,
    status: "violation",
    items: [validItem()],
  };
}

function validItem(): JsonObject {
  return { id: "conditional_branch", count: 4, points: 1, subtotal: 4 };
}

function validFile(): JsonObject {
  return { path: "src/order.ts", language: "typescript", units: [validUnit()] };
}

function validReport(): JsonObject {
  return {
    root: ".",
    blocked: true,
    filter: "all",
    explain: false,
    partial: false,
    elapsed_ms: 7,
    files: [validFile()],
    uncovered: [],
    summary: { units: 1, violations: 1, at_limit: 0 },
  };
}

function reportWithFile(fileChanges: JsonObject): string {
  return JSON.stringify({ ...validReport(), files: [{ ...validFile(), ...fileChanges }] });
}

function reportWithUnit(unitChanges: JsonObject): string {
  return reportWithFile({ units: [{ ...validUnit(), ...unitChanges }] });
}

function reportWithItem(item: JsonObject): string {
  return reportWithUnit({ items: [item] });
}

function validOccurrence(): JsonObject {
  return {
    item: "conditional_branch",
    path: "src/order.extra.ts",
    line: 4,
    col: 5,
    end_line: 4,
    end_col: 7,
    count: 1,
    points: 1,
  };
}

function reportWithOccurrence(occurrence: JsonObject): string {
  return reportWithUnit({ occurrences: [occurrence] });
}

function withoutField(source: JsonObject, field: string): JsonObject {
  return Object.fromEntries(Object.entries(source).filter(([name]) => name !== field));
}

describe("parseReport", () => {
  it("returns the report when each field that the extension reads is valid", () => {
    expect(parseReport(JSON.stringify(validReport()))).toEqual(validReport());
  });

  it.each(["ok", "at_limit", "violation"])("accepts a unit with the status %s", (status) => {
    const report = parseReport(reportWithUnit({ status }));

    expect(report?.files[0]?.units[0]?.status).toBe(status);
  });

  it("rejects a unit of version 1 of the contract", () => {
    const versionOneUnit = { ...withoutField(validUnit(), "items"), metrics: [], exceeds: true };

    expect(parseReport(reportWithFile({ units: [versionOneUnit] }))).toBeUndefined();
  });

  it("accepts a report with no files", () => {
    const report = parseReport(JSON.stringify({ ...validReport(), files: [] }));

    expect(report?.files).toEqual([]);
  });

  it("accepts file warnings that are strings", () => {
    const report = parseReport(reportWithFile({ units: [], warnings: ["syntax error at 3:14"] }));

    expect(report?.files[0]?.warnings).toEqual(["syntax error at 3:14"]);
  });

  it("accepts a unit with the occurrences of --explain", () => {
    const report = parseReport(reportWithOccurrence(validOccurrence()));

    expect(report?.files[0]?.units[0]?.occurrences).toEqual([validOccurrence()]);
  });

  it.each(["", "Report written to cdd-report.json", "{", "null", "[]", '"text"'])(
    "rejects stdout that is not a JSON report: %j",
    (stdout) => {
      expect(parseReport(stdout)).toBeUndefined();
    },
  );

  it.each(["partial", "blocked", "files"])("rejects a report with no %s field", (field) => {
    expect(parseReport(JSON.stringify(withoutField(validReport(), field)))).toBeUndefined();
  });

  it.each(["path", "units"])("rejects a file with no %s field", (field) => {
    const report = { ...validReport(), files: [withoutField(validFile(), field)] };

    expect(parseReport(JSON.stringify(report))).toBeUndefined();
  });

  it.each(["name", "kind", "files", "line", "total", "limit", "status", "items"])(
    "rejects a unit with no %s field",
    (field) => {
      const report = reportWithFile({ units: [withoutField(validUnit(), field)] });

      expect(parseReport(report)).toBeUndefined();
    },
  );

  it.each(["id", "count", "points", "subtotal"])("rejects an item with no %s field", (field) => {
    expect(parseReport(reportWithItem(withoutField(validItem(), field)))).toBeUndefined();
  });

  it.each(["item", "path", "line", "col", "end_line", "end_col", "count", "points"])(
    "rejects an occurrence with no %s field",
    (field) => {
      const occurrence = withoutField(validOccurrence(), field);

      expect(parseReport(reportWithOccurrence(occurrence))).toBeUndefined();
    },
  );

  it.each([
    ["partial", { partial: "false" }],
    ["blocked", { blocked: 0 }],
    ["files", { files: {} }],
  ])("rejects a report with a %s field of the wrong type", (_field, changes) => {
    expect(parseReport(JSON.stringify({ ...validReport(), ...changes }))).toBeUndefined();
  });

  it.each([
    ["path", { path: 1 }],
    ["units", { units: "none" }],
    ["warnings", { warnings: "syntax error" }],
    ["warnings item", { warnings: [1] }],
  ])("rejects a file with a %s of the wrong type", (_field, changes) => {
    expect(parseReport(reportWithFile(changes))).toBeUndefined();
  });

  it.each([
    ["name", { name: 1 }],
    ["kind", { kind: null }],
    ["line", { line: "1" }],
    ["files", { files: "src/order.ts" }],
    ["files item", { files: [1] }],
    ["total", { total: "11" }],
    ["limit", { limit: "10" }],
    ["status", { status: "exceeds" }],
    ["items", { items: {} }],
    ["occurrences", { occurrences: {} }],
  ])("rejects a unit with a %s field of the wrong type", (_field, changes) => {
    expect(parseReport(reportWithUnit(changes))).toBeUndefined();
  });

  it.each([
    ["id", { id: 1 }],
    ["count", { count: "4" }],
    ["points", { points: "1" }],
    ["subtotal", { subtotal: null }],
  ])("rejects an item with a %s field of the wrong type", (_field, changes) => {
    expect(parseReport(reportWithItem({ ...validItem(), ...changes }))).toBeUndefined();
  });

  it.each([
    ["item", { item: 1 }],
    ["path", { path: null }],
    ["line", { line: "4" }],
    ["end_col", { end_col: null }],
    ["points", { points: "1" }],
  ])("rejects an occurrence with a %s field of the wrong type", (_field, changes) => {
    expect(parseReport(reportWithOccurrence({ ...validOccurrence(), ...changes }))).toBeUndefined();
  });
});
