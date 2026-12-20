import { describe, expect, it } from "vitest";
import { goFunctionLinesOf } from "./goFunctionLine";

const lines = [
  "package kotlin",
  "",
  "var isOn = a && b",
  "",
  "func (c *collector) typeRef(",
  "\tn *ts.Node,",
  ") (jvm.Ref, bool) {",
  "\tisEmpty := func() bool { return n == nil }",
  "\tif isEmpty() {",
  "\t}",
  "}",
  "",
  "type dottedName struct {",
  "\tend *ts.Node",
  "}",
];

function functionLineOf(line: number): number | undefined {
  return goFunctionLinesOf((candidate) => lines[candidate] ?? "")(line);
}

describe("goFunctionLinesOf", () => {
  it("is the line of the function itself", () => {
    expect(functionLineOf(4)).toBe(4);
  });

  it("is the line of the function for a closure in it, after a signature of many lines", () => {
    expect(functionLineOf(7)).toBe(4);
    expect(functionLineOf(8)).toBe(4);
  });

  it("is undefined for a line of a variable or a type declaration", () => {
    expect(functionLineOf(2)).toBeUndefined();
    expect(functionLineOf(13)).toBeUndefined();
  });

  it("is undefined when no declaration is above the line", () => {
    expect(functionLineOf(0)).toBeUndefined();
  });
});

describe("the reading of the document", () => {
  const bigFunction = ["func generated() {", ...Array.from({ length: 50_000 }, () => "\tif ok {")];

  function countedLookup() {
    const reads = { count: 0 };
    const functionLineAt = goFunctionLinesOf((line) => {
      reads.count += 1;
      return bigFunction[line] ?? "";
    });
    return { reads, functionLineAt };
  }

  it("reads each line once, whatever the order of the lines that are asked", () => {
    const { reads, functionLineAt } = countedLookup();

    expect([functionLineAt(40_000), functionLineAt(100), functionLineAt(39_999)]).toEqual([
      0, 0, 0,
    ]);
    expect(reads.count).toBe(40_001);
  });

  it("does not read a line below the highest line that is asked", () => {
    const { reads, functionLineAt } = countedLookup();

    functionLineAt(10);

    expect(reads.count).toBe(11);
  });
});
