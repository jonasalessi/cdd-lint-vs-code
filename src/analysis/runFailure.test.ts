import { describe, expect, it } from "vitest";
import { parseFailure } from "./runFailure";

describe("parseFailure", () => {
  it.each([
    { code: "E1001", message: "cdd.config.yaml" },
    { message: "a.ts is excluded by the configuration" },
  ])("reads the error document %j", (error) => {
    expect(parseFailure(JSON.stringify({ error }))).toEqual(error);
  });

  it.each([
    ["empty stdout", ""],
    ["text", "Report written to cdd-report.json\n"],
    ["a report", '{"blocked":false,"partial":false,"files":[]}'],
    ["a document with no message", '{"error":{"code":"E1001"}}'],
    ["a code that is not a string", '{"error":{"code":1001,"message":"a.yaml"}}'],
  ])("gives undefined for %s", (_case, stdout) => {
    expect(parseFailure(stdout)).toBeUndefined();
  });
});
