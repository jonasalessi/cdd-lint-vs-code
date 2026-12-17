import { describe, expect, it } from "vitest";
import { arrayOf, isBoolean, isNumber, isString, objectOf, oneOf, optional } from "./jsonChecks";

describe("jsonChecks", () => {
  it.each([
    [isString, "text", 1],
    [isNumber, 1, "1"],
    [isBoolean, false, 0],
  ])("accepts its own type and rejects another", (check, accepted, rejected) => {
    expect(check(accepted)).toBe(true);
    expect(check(rejected)).toBe(false);
  });

  it("arrayOf accepts an array whose items all pass, also an empty array", () => {
    expect(arrayOf(isString)(["a", "b"])).toBe(true);
    expect(arrayOf(isString)([])).toBe(true);
  });

  it.each([[["a", 1]], ["a"], [{ 0: "a" }]])("arrayOf rejects %j", (value) => {
    expect(arrayOf(isString)(value)).toBe(false);
  });

  it("optional accepts undefined and a value that passes, and rejects null", () => {
    expect(optional(isString)(undefined)).toBe(true);
    expect(optional(isString)("a")).toBe(true);
    expect(optional(isString)(null)).toBe(false);
  });

  it("oneOf accepts only the listed values", () => {
    expect(oneOf(["ok", "at_limit"])("at_limit")).toBe(true);
    expect(oneOf(["ok", "at_limit"])("violation")).toBe(false);
  });

  it("objectOf accepts an object whose named fields pass, and ignores other fields", () => {
    expect(objectOf({ name: isString })({ name: "Order", extra: 1 })).toBe(true);
  });

  it.each([[{ name: 1 }], [{}], [null], [["Order"]], ["Order"]])("objectOf rejects %j", (value) => {
    expect(objectOf({ name: isString })(value)).toBe(false);
  });
});
