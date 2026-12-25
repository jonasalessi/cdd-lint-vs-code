import { describe, expect, it } from "vitest";
import { openMarkAfter } from "./goOpenText";

describe("openMarkAfter", () => {
  it.each([
    ["one string literal", `"${"a".repeat(17_000_000)}"`],
    ["empty strings", '"",'.repeat(5_500_000)],
    ["block comments", "/**/".repeat(4_100_000)],
  ])("is empty after a very long line of %s", (_text, line) => {
    expect(openMarkAfter(line, "")).toBe("");
  });
});
