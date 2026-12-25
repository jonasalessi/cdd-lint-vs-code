import { describe, expect, it } from "vitest";
import { isInSupportedRange, isNewerThanSupportedRange } from "./supportedRange";

describe("isInSupportedRange", () => {
  it.each([
    [0, 5, 0],
    [0, 5, 99],
    [0, 6, 0],
    [0, 6, 99],
  ] as const)("accepts %i.%i.%i, from v0.5.0 and earlier than v0.7.0", (...numbers) => {
    expect(isInSupportedRange(numbers)).toBe(true);
  });

  it.each([
    [0, 4, 99],
    [0, 7, 0],
    [0, 10, 0],
    [1, 0, 0],
  ] as const)("rejects %i.%i.%i, outside the range", (...numbers) => {
    expect(isInSupportedRange(numbers)).toBe(false);
  });
});

describe("isNewerThanSupportedRange", () => {
  it.each([
    [0, 7, 0],
    [0, 10, 0],
    [1, 0, 0],
  ] as const)("is true for %i.%i.%i, from v0.7.0 up", (...numbers) => {
    expect(isNewerThanSupportedRange(numbers)).toBe(true);
  });

  it.each([
    [0, 4, 99],
    [0, 5, 0],
    [0, 6, 99],
  ] as const)("is false for %i.%i.%i, earlier than v0.7.0", (...numbers) => {
    expect(isNewerThanSupportedRange(numbers)).toBe(false);
  });
});
