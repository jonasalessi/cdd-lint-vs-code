import { describe, expect, it } from "vitest";
import type { CddOccurrence } from "@app/analysis/report";
import { documentUnitOf } from "@app/analysis/unitFixtures";
import { scoreTitleOf, shareTitleOf } from "./scoreTitle";

function pointsOnLine(line: number, points: number): CddOccurrence {
  return { item: "loop", path: "a.go", line, col: 1, end_line: line, end_col: 2, count: 1, points };
}

const collector = documentUnitOf({
  name: "collector",
  kind: "struct",
  total: 25,
  limit: 25,
  status: "at_limit",
  isDeclaredInDocument: false,
  occurrences: [pointsOnLine(24, 1), pointsOnLine(25, 10)],
});

describe("scoreTitleOf", () => {
  it("gives only the score to a type declared in the document", () => {
    expect(scoreTitleOf(documentUnitOf({ total: 13, limit: 25 }))).toBe("ICP: 13 / 25");
  });

  it("names the group of the functions outside types", () => {
    const group = documentUnitOf({ kind: "outside_types", total: 5, limit: 25 });

    expect(scoreTitleOf(group)).toBe("functions outside types · ICP: 5 / 25");
  });

  it("names the type of methods that no measured file declares", () => {
    const methods = documentUnitOf({ name: "example.com/shop.Order", kind: "methods", limit: 7 });

    expect(scoreTitleOf(methods)).toBe("Order · ICP: 4 / 7");
  });

  it("names a type declared elsewhere and counts its points in the document", () => {
    expect(scoreTitleOf(collector)).toBe("collector · ICP: 25 / 25 (at limit) · 11 in this file");
  });

  it("drops the import path from the name of a type declared elsewhere", () => {
    const name = "example.com/shop.v2/java.collector";

    expect(scoreTitleOf({ ...collector, name, status: "ok" })).toBe(
      "collector · ICP: 25 / 25 · 11 in this file",
    );
  });
});

describe("a unit over its limit", () => {
  const over = { ...collector, total: 27, status: "violation" as const };

  it("has a warning on the label of its type", () => {
    expect(scoreTitleOf(over)).toBe(
      "$(warning) collector · ICP: 27 / 25 (over by 2) · 11 in this file",
    );
  });

  it("has a warning on the label of each of its functions", () => {
    expect(shareTitleOf(over, 5)).toBe("$(warning) 5 ICP here · collector: 27 / 25 (over by 2)");
  });
});

describe("shareTitleOf", () => {
  it("gives the points of the function before the score of its type", () => {
    expect(shareTitleOf(collector, 4)).toBe("4 ICP here · collector: 25 / 25 (at limit)");
  });

  it("names the group of the functions outside types", () => {
    const group = documentUnitOf({ kind: "outside_types", total: 5, limit: 25 });

    expect(shareTitleOf(group, 2)).toBe("2 ICP here · functions outside types: 5 / 25");
  });

  it("names a file unit by its file, not by the text after the last dot of its path", () => {
    const file = documentUnitOf({ name: "order/discount.go", kind: "file", total: 3, limit: 7 });

    expect(shareTitleOf(file, 2)).toBe("2 ICP here · discount.go: 3 / 7");
  });

  it("names a file unit that has no folder by its file", () => {
    const file = documentUnitOf({ name: "discount.go", kind: "file", total: 3, limit: 7 });

    expect(shareTitleOf(file, 2)).toBe("2 ICP here · discount.go: 3 / 7");
  });
});
