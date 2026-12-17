import { describe, expect, it } from "vitest";
import { excessOf } from "./excessOf";
import { violationOf } from "./unitFixtures";

describe("excessOf", () => {
  it("gives the difference between the total and the limit", () => {
    expect(excessOf(violationOf({ total: 12, limit: 10 }))).toBe(2);
  });

  it("gives 1 for a unit one point over its limit", () => {
    expect(excessOf(violationOf({ total: 8, limit: 7 }))).toBe(1);
  });
});
