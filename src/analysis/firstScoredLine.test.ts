import { describe, expect, it } from "vitest";
import { firstScoredLineOf } from "./firstScoredLine";
import type { CddOccurrence } from "./report";

function occurrenceOn(line: number, points = 1): CddOccurrence {
  return { item: "loop", path: "a.go", line, col: 1, end_line: line, end_col: 2, count: 1, points };
}

describe("firstScoredLineOf", () => {
  it("is the smallest line, in any report order", () => {
    expect(firstScoredLineOf([occurrenceOn(41), occurrenceOn(30)])).toBe(30);
  });

  it("ignores an occurrence that adds no point", () => {
    expect(firstScoredLineOf([occurrenceOn(20, 0), occurrenceOn(30)])).toBe(30);
  });

  it("is 0 when no line adds a point", () => {
    expect(firstScoredLineOf([occurrenceOn(20, 0)])).toBe(0);
    expect(firstScoredLineOf([])).toBe(0);
  });
});
