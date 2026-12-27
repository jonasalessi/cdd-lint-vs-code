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
    ["a byte order mark before it", "\uFEFFreporter:\n  outputFile: victim.ts\n"],
    ["a second document", "reporter:\n  format: console\n---\nreporter:\n  outputFile: a.ts\n"],
  ])("gives set for an outputFile behind %s", (_case, configText) => {
    expect(readOutputFile(configText)).toEqual({ kind: "set" });
  });

  it.each([
    ["a trailing document marker", "reporter:\n  format: console\n---\n"],
    ["a second document", "reporter:\n  format: console\n---\nnotes: none\n"],
    ["CRLF line ends", "reporter:\r\n  format: console\r\n"],
  ])("gives not-set for a file with %s", (_case, configText) => {
    expect(readOutputFile(configText)).toEqual({ kind: "not-set" });
  });

  it.each([
    ["a key that cdd does not know", "reporter:\n  colour: true\n"],
    ["a flow key that only cdd reads as outputFile", "reporter: {?!x outputFile: victim.ts}\n"],
    ["a quoted merge sign", 'reporter:\n  "<<": {outputFile: victim.ts}\n'],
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

    // Each level merges the level before it several times, so the work grows with a power of the
    // levels. The parser refuses such a document when it has few aliases.
    it.each([
      ["above the limit", 3, 16],
      ["at the limit", 2, 10],
    ])("refuses nested merge keys %s", { timeout: 2_000 }, (_case, merges, levels) => {
      const chain = Array.from({ length: levels }, (_, index) => {
        const sources = Array.from({ length: merges }, () => `*a${index}`).join(", ");
        return `a${index + 1}: &a${index + 1} {<<: [${sources}]}\n`;
      });

      expect(readOutputFile(`a0: &a0 {k: 1}\n${chain.join("")}`).kind).toBe("unparsable");
    });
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
