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

describe("a line that starts inside a raw string or a block comment", () => {
  // The function line of each line of a document.
  function functionLinesOf(document: string[]) {
    return document.map((_, line) => goFunctionLinesOf((next) => document[next] ?? "")(line));
  }

  it.each([
    ["type", "a raw string", "\ttext := `", "`"],
    ["func", "a raw string", "\ttext := `", "`"],
    ["type", "a block comment", "\t/*", "*/"],
    ["func", "a block comment", "\t/*", "*/"],
  ])("does not read %s in %s as a declaration", (keyword, _place, open, close) => {
    const document = ["func first() {", open, `${keyword} Query {`, close, "\tif ok {", "}"];

    expect(functionLinesOf(document)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it.each([
    ["a raw string", "var text = `", "func inner() {`"],
    ["a block comment", "/*", "func inner() { */"],
  ])("reads the declaration below the end of %s", (_place, open, lastLine) => {
    const document = [open, lastLine, "func next() {", "\tif ok {"];

    expect(functionLinesOf(document)).toEqual([undefined, undefined, 2, 2]);
  });

  it.each([
    ["a backtick in a line comment", "\t// the ` character"],
    ["a block comment mark in a line comment", "\t// see api/*"],
    ["a backtick in a string", '\tmark := "`"'],
    ["a backtick after an escaped quote", '\tmark := "\\"`"'],
    ["a block comment mark in a string", '\tglob := "api/*"'],
    ["a backtick in a rune", "\tmark := '`'"],
    ["a backtick after an escaped quote in a rune", "\tmarks := []rune{'\\'', '`'}"],
    ["a string that is not closed", '\tmark := "`'],
    ["a raw string closed on its line", "\tmark := `/*`"],
    ["a block comment closed on its line", "\t/* the ` character */"],
  ])("reads the declaration below %s", (_text, line) => {
    expect(functionLinesOf(["func first() {", line, "}", "func next() {"])).toEqual([0, 0, 0, 3]);
  });

  it("reads a raw string that opens after another one closes on the same line", () => {
    const document = [
      "func first() {",
      "\ttext := `a` + `",
      "type Query {",
      "` // `",
      "func b() {",
    ];

    expect(functionLinesOf(document)).toEqual([0, 0, 0, 0, 4]);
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

  it.each([
    ["a string", `"${"a".repeat(5_000_000)}`],
    ["escapes", `"${"\\a".repeat(5_000_000)}`],
    ["escaped quotes", '"\\'.repeat(2_000_000)],
    ["marks in a raw string", `\`${"/*".repeat(2_000_000)}\``],
    ["block comments", "/**/".repeat(500_000)],
  ])("reads a line with millions of characters of %s", (_text, longLine) => {
    const document = ["func first() {", longLine, "func next() {"];

    expect(goFunctionLinesOf((line) => document[line] ?? "")(2)).toBe(2);
  });
});
