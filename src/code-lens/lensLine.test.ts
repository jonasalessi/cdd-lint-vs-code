import { describe, expect, it } from "vitest";
import { documentUnitOf } from "@app/analysis/unitFixtures";
import { lensLineOf } from "./lensLine";

const goLines = [
  "package kotlin",
  "",
  "func typeName(c *collector) {}",
  "",
  "func (c *collector) typeRef(",
  "\tn *ts.Node,",
  ") (jvm.Ref, bool) {",
  "\tisEmpty := func() bool { return n == nil }",
  "\tif isEmpty() {",
  "\t}",
  "}",
];

function lensLineFor(line: number, isDeclaredInDocument: boolean, lines = goLines): number {
  const unit = documentUnitOf({ line, isDeclaredInDocument });
  return lensLineOf(unit, (candidate) => lines[candidate] ?? "");
}

describe("lensLineOf", () => {
  it("is the line of a unit declared in the document", () => {
    expect(lensLineFor(9, true)).toBe(8);
  });

  it("is the line of the method that holds the first point of a type declared elsewhere", () => {
    expect(lensLineFor(9, false)).toBe(4);
  });

  it("is the line of the method when its first point is on that line", () => {
    expect(lensLineFor(5, false)).toBe(4);
  });

  it("is the line of the first point when no function is above it", () => {
    expect(lensLineFor(2, false, ["class A {", "  if (a) {}"])).toBe(1);
  });
});
