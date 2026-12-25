import { describe, expect, it } from "vitest";
import { classifyFailure, isInputError } from "./classifyFailure";

const outsideMessage = "../order.ts is outside ., the directory of the configuration";

describe("classifyFailure", () => {
  it.each([
    ["E1001", "cdd.config.yaml", "failed"],
    ["E1002", "cdd.config.yaml: yaml: line 1", "config-error"],
    ["E1002", "outputFile is outside the directory of the configuration", "config-error"],
    ["E1003", outsideMessage, "not-applicable"],
    ["E1003", "unknown flag: --explain", "failed"],
    ["E2001", "analyze src/order.ts: open src/order.ts", "failed"],
    ["E9999", "a failure of a later release", "failed"],
    [undefined, "src/order.ts is excluded by the configuration", "not-applicable"],
    [undefined, "src/order.ts: no configured language claims this file", "not-applicable"],
    [undefined, "src/order.ts: no such file or directory", "failed"],
  ])("for the code %s and %j gives %s", (code, message, outcome) => {
    expect(classifyFailure({ code, message })).toBe(outcome);
  });

  it("gives failed for a failure that cdd did not explain", () => {
    expect(classifyFailure(undefined)).toBe("failed");
  });
});

describe("isInputError", () => {
  it.each([
    ["E1001", true],
    ["E2001", true],
    [undefined, true],
    ["E1003", false],
  ])("for the code %s gives %s", (code, expected) => {
    expect(isInputError({ code, message: "any" })).toBe(expected);
  });

  it("gives false for a failure that cdd did not explain", () => {
    expect(isInputError(undefined)).toBe(false);
  });
});
