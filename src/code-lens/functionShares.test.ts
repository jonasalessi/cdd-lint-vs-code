import { describe, expect, it } from "vitest";
import type { CddOccurrence } from "@app/analysis/report";
import { functionSharesOf } from "./functionShares";
import { goFunctionLinesOf } from "./goFunctionLine";

const lines = ["var ok = a && b", "func first() {", "\tif a {", "}", "func second() {", "\tif b {"];

function pointsOnLine(line: number, points = 1): CddOccurrence {
  return { item: "loop", path: "a.go", line, col: 1, end_line: line, end_col: 2, count: 1, points };
}

function sharesOf(...occurrences: CddOccurrence[]) {
  return functionSharesOf(
    occurrences,
    goFunctionLinesOf((line) => lines[line] ?? ""),
  );
}

describe("functionSharesOf", () => {
  it("adds the points of each function, in line order", () => {
    const shares = sharesOf(pointsOnLine(6, 2), pointsOnLine(3), pointsOnLine(2));

    expect(shares).toEqual([
      { line: 1, points: 2 },
      { line: 4, points: 2 },
    ]);
  });

  it("gives no share to a function whose occurrences add no point", () => {
    expect(sharesOf(pointsOnLine(3, 0))).toEqual([]);
  });

  it("leaves out the points outside the functions", () => {
    expect(sharesOf(pointsOnLine(1))).toEqual([]);
  });

  it("reads each line once for a function that has a score on each of its many lines", () => {
    const lineCount = 20_000;
    const reads = { count: 0 };
    const functionLineAt = goFunctionLinesOf((line) => {
      reads.count += 1;
      return line === 0 ? "func generated() {" : "\tif ok {";
    });
    const occurrences = Array.from({ length: lineCount }, (_, index) => pointsOnLine(index + 1));

    expect(functionSharesOf(occurrences, functionLineAt)).toEqual([{ line: 0, points: lineCount }]);
    expect(reads.count).toBe(lineCount);
  });
});
