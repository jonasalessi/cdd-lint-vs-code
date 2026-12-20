import { describe, expect, it } from "vitest";
import { goFunctionLineOf } from "./goFunctionLine";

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
  return goFunctionLineOf(line, (candidate) => lines[candidate] ?? "");
}

describe("goFunctionLineOf", () => {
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
