import { describe, expect, it } from "vitest";
import { decodeConfig } from "./decodeConfig";

const configText = "reporter:\n  outputFile: report-é.json\n";
const textWithMark = `\uFEFF${configText}`;

describe("decodeConfig", () => {
  it("reads a UTF-8 file", () => {
    expect(decodeConfig(Buffer.from(configText, "utf8"))).toBe(configText);
  });

  it("reads a UTF-16 little endian file with a byte order mark", () => {
    expect(decodeConfig(Buffer.from(textWithMark, "utf16le"))).toBe(textWithMark);
  });

  it("reads a UTF-16 big endian file with a byte order mark", () => {
    const bytes = Buffer.from(textWithMark, "utf16le").swap16();
    const original = Buffer.from(bytes);

    expect(decodeConfig(bytes)).toBe(textWithMark);
    expect(bytes).toEqual(original);
  });

  it("reads an empty file", () => {
    expect(decodeConfig(Buffer.alloc(0))).toBe("");
  });
});
