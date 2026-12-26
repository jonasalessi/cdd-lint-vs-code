import { describe, expect, it } from "vitest";
import {
  isInSupportedRange,
  isNewerThanSupportedRange,
  minimumVersionText,
  supportedRangeText,
} from "./supportedRange";

describe("isInSupportedRange", () => {
  it.each([
    [0, 7, 0],
    [0, 7, 99],
    [0, 8, 0],
    [0, 8, 99],
  ] as const)("accepts %i.%i.%i, from v0.7.0 and earlier than v0.9.0", (...numbers) => {
    expect(isInSupportedRange(numbers)).toBe(true);
  });

  it.each([
    [0, 6, 99],
    [0, 9, 0],
    [0, 10, 0],
    [1, 0, 0],
  ] as const)("rejects %i.%i.%i, outside the range", (...numbers) => {
    expect(isInSupportedRange(numbers)).toBe(false);
  });
});

describe("isNewerThanSupportedRange", () => {
  it.each([
    [0, 9, 0],
    [0, 10, 0],
    [1, 0, 0],
  ] as const)("is true for %i.%i.%i, from v0.9.0 up", (...numbers) => {
    expect(isNewerThanSupportedRange(numbers)).toBe(true);
  });

  it.each([
    [0, 6, 99],
    [0, 7, 0],
    [0, 7, 99],
    [0, 8, 99],
  ] as const)("is false for %i.%i.%i, earlier than v0.9.0", (...numbers) => {
    expect(isNewerThanSupportedRange(numbers)).toBe(false);
  });
});

it("names the versions for the messages", () => {
  expect(minimumVersionText).toBe("v0.7.0");
  expect(supportedRangeText).toBe("v0.7.0 or later and earlier than v0.9.0");
});
