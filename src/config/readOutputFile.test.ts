import { describe, expect, it } from "vitest";
import { readOutputFile } from "./readOutputFile";

describe("readOutputFile", () => {
  it.each([
    ["the value is null", "reporter:\n  format: console\n  outputFile: null\n"],
    ["the value is the YAML null sign", "reporter:\n  outputFile: ~\n"],
    ["the value is empty", "reporter:\n  outputFile:\n"],
    ["the key is absent", "reporter:\n  format: console\n"],
    ["the reporter section is absent", "version: 1\n"],
    ["the reporter section is null", "reporter: null\n"],
    ["the reporter section is not a mapping", "reporter: console\n"],
    ["the file is empty", ""],
  ])("gives not-set when %s", (_case, configText) => {
    expect(readOutputFile(configText)).toEqual({ kind: "not-set" });
  });

  it.each([
    ["a string", "reporter:\n  outputFile: report.json\n"],
    ["an empty string", 'reporter:\n  outputFile: ""\n'],
    ["the string null in quotes", 'reporter:\n  outputFile: "null"\n'],
    ["a boolean", "reporter:\n  outputFile: false\n"],
    ["a number", "reporter:\n  outputFile: 0\n"],
    ["a mapping", "reporter:\n  outputFile:\n    path: report.json\n"],
  ])("gives set when the value is %s", (_case, configText) => {
    expect(readOutputFile(configText)).toEqual({ kind: "set" });
  });

  // cdd follows each of these, so the extension must see the outputFile too.
  it.each([
    ["a line that ends with CR", "reporter:\r  outputFile: victim.ts\r"],
    ["a CR in a comment", "reporter:\n  format: console # x\r  outputFile: victim.ts\n"],
    ["a NEL in a comment", "reporter:\n  format: console # x\u0085  outputFile: victim.ts\n"],
    ["a LS in a comment", "reporter:\n  format: console # x\u2028  outputFile: victim.ts\n"],
    ["a PS in a comment", "reporter:\n  format: console # x\u2029  outputFile: victim.ts\n"],
    ["a merge key", "reporter:\n  format: console\n  <<: {outputFile: victim.ts}\n"],
    ["a merge of a list", "reporter:\n  <<: [{outputFile: victim.ts}]\n"],
    ["a merge in a merge", "reporter:\n  <<: {<<: {outputFile: victim.ts}}\n"],
    ["a merge of an alias", "x: &x {outputFile: victim.ts}\nreporter:\n  <<: *x\n"],
    ["a merge at the top level", "<<: {reporter: {outputFile: victim.ts}}\n"],
    ["a reporter key with the merge tag", "!!merge reporter:\n  outputFile: victim.ts\n"],
    ["a key with the merge tag", "reporter:\n  !!merge outputFile: victim.ts\n"],
    ["an alias as the reporter section", "x: &x {outputFile: victim.ts}\nreporter: *x\n"],
    ["an alias as the value", "x: &x victim.ts\nreporter:\n  outputFile: *x\n"],
    ["a byte order mark before it", "\uFEFFreporter:\n  outputFile: victim.ts\n"],
    ["a second document", "reporter:\n  format: console\n---\nreporter:\n  outputFile: a.ts\n"],
  ])("gives set for an outputFile behind %s", (_case, configText) => {
    expect(readOutputFile(configText)).toEqual({ kind: "set" });
  });

  it.each([
    ["a trailing document marker", "reporter:\n  format: console\n---\n"],
    ["a second document", "reporter:\n  format: console\n---\nnotes: none\n"],
    ["CRLF line ends", "reporter:\r\n  format: console\r\n"],
    ["a null that wins over a merge", "reporter:\n  <<: {outputFile: a.ts}\n  outputFile: null\n"],
    ["a null in the first merge", "reporter:\n  <<: [{outputFile: null}, {outputFile: a.ts}]\n"],
    ["a null behind an alias", "x: &x null\nreporter:\n  outputFile: *x\n"],
    ["an alias as a key in another section", "x: &x go\nunits:\n  *x : type\n"],
    ["a mapping that merges itself", "reporter: &x\n  format: console\n  <<: *x\n"],
  ])("gives not-set for a file with %s", (_case, configText) => {
    expect(readOutputFile(configText)).toEqual({ kind: "not-set" });
  });

  it.each([
    ["a key that cdd does not know", "reporter:\n  colour: true\n"],
    ["a flow key that only cdd reads as outputFile", "reporter: {?!x outputFile: victim.ts}\n"],
    ["a quoted merge sign", 'reporter:\n  "<<": {outputFile: victim.ts}\n'],
    ["a merge sign with the tag of a string", "reporter:\n  <<: {!!str <<: {format: json}}\n"],
    ["a merge of a string", "reporter:\n  <<: victim.ts\n"],
    ["an alias without an anchor", "reporter:\n  outputFile: *x\n"],
  ])("gives unparsable for a reporter section with %s", (_case, configText) => {
    expect(readOutputFile(configText).kind).toBe("unparsable");
  });

  it("gives unparsable when a later document cannot be parsed", () => {
    expect(readOutputFile("reporter: {}\n---\nitems: [\n").kind).toBe("unparsable");
  });

  it("gives unparsable with the parser error for YAML that cannot be parsed", () => {
    const setting = readOutputFile("reporter:\n  outputFile: [report.json\n");

    expect(setting.kind).toBe("unparsable");
    expect(setting).toHaveProperty("reason", expect.stringMatching(/YAML/));
  });

  it("gives unparsable for a tab indentation, which the YAML syntax does not allow", () => {
    expect(readOutputFile("reporter:\n\toutputFile: null\n").kind).toBe("unparsable");
  });

  describe("alias limit", () => {
    // Each alias has its own anchor, because the parser limits the aliases of one anchor.
    function textWithAliases(count: number): string {
      const items = Array.from({ length: count }, (_, index) => `- &a${index} x\n- *a${index}\n`);
      return `notes:\n${items.join("")}reporter:\n  outputFile: report.json\n`;
    }

    it("reads a document at the limit", () => {
      expect(readOutputFile(textWithAliases(20))).toEqual({ kind: "set" });
    });

    it("gives unparsable with the limit for a document above it", () => {
      expect(readOutputFile(textWithAliases(21))).toEqual({
        kind: "unparsable",
        reason: expect.stringMatching(/^The file has more than 20 aliases/) as string,
      });
    });

    // Each level merges the level before it several times, so the merges of the last level grow with
    // a power of the levels.
    function textWithNestedMerges(merges: number, levels: number): string {
      const chain = Array.from({ length: levels }, (_, index) => {
        const sources = Array.from({ length: merges }, () => `*a${index}`).join(", ");
        return `a${index + 1}: &a${index + 1} {<<: [${sources}]}\n`;
      });
      return `a0: &a0 {outputFile: a.ts}\n${chain.join("")}reporter: *a${levels}\n`;
    }

    it("refuses nested merge keys above the limit", { timeout: 2_000 }, () => {
      expect(readOutputFile(textWithNestedMerges(3, 16)).kind).toBe("unparsable");
    });

    it("reads nested merge keys at the limit", { timeout: 2_000 }, () => {
      expect(readOutputFile(textWithNestedMerges(2, 9))).toEqual({ kind: "set" });
    });
  });

  describe("an alias as a key", () => {
    const reason = "The extension does not read the alias *x as a key. Replace it with its value";

    // The parser does not report that such a key repeats another one. In a merge, cdd accepts both and
    // uses the first value.
    it.each([
      ["in reporter", "x: &x outputFile\nreporter:\n  outputFile: a.ts\n  *x : null\n"],
      ["in a merge", "x: &x outputFile\nreporter:\n  <<: {outputFile: a.ts, *x : null}\n"],
      ["at the top level", "x: &x reporter\nreporter:\n  outputFile: a.ts\n*x : null\n"],
    ])("gives unparsable with a fix for a key %s", (_case, configText) => {
      expect(readOutputFile(configText)).toEqual({ kind: "unparsable", reason });
    });
  });

  // It took several seconds when each merge copied all the keys of the large mapping.
  it("reads deep merge keys of a large mapping in a short time", { timeout: 2_000 }, () => {
    const keys = Array.from({ length: 3_000 }, (_, index) => `k${index}: 1`).join(", ");
    const deepMerge = `${"{<<: ".repeat(700)}*a${"}".repeat(700)}`;
    const aliasesOf = (name: string): string => Array.from({ length: 9 }, () => name).join(", ");
    const lines = [
      `a: &a {${keys}}`,
      `b: &b ${deepMerge}`,
      `c: &c {<<: [${aliasesOf("*b")}]}`,
      `d: {<<: [${aliasesOf("*c")}]}`,
      "reporter: {outputFile: report.json}",
    ];

    expect(readOutputFile(lines.join("\n"))).toEqual({ kind: "set" });
  });

  // It took more than 10 seconds when each key that is a collection became a string.
  it("reads keys that are nested collections in a short time", { timeout: 2_000 }, () => {
    const key = `${"? ".repeat(300)}[${"1,".repeat(6_000)}1]\n`;

    expect(readOutputFile(`${key}---\nreporter:\n  outputFile: report.json\n`)).toEqual({
      kind: "set",
    });
  });

  it("gives unparsable for a reporter key that is a collection", () => {
    expect(readOutputFile("reporter:\n  ? [outputFile]\n  : report.json\n").kind).toBe(
      "unparsable",
    );
  });
});
