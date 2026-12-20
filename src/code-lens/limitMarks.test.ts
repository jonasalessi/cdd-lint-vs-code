import { describe, expect, it } from "vitest";
import { documentUnitOf, violationOf } from "@app/analysis/unitFixtures";
import { markedTitleOf, ratioOf } from "./limitMarks";

const underLimit = documentUnitOf({ total: 4, limit: 10 });
const atLimit = documentUnitOf({ total: 10, limit: 10, status: "at_limit" });
const overLimit = violationOf({ total: 12, limit: 10 });

describe("ratioOf", () => {
  it("gives the score and the limit", () => {
    expect(ratioOf(underLimit)).toBe("4 / 10");
  });

  it("says that a unit is at its limit", () => {
    expect(ratioOf(atLimit)).toBe("10 / 10 (at limit)");
  });

  it("says by how much a unit is over its limit", () => {
    expect(ratioOf(overLimit)).toBe("12 / 10 (over by 2)");
  });
});

describe("markedTitleOf", () => {
  it("starts the label of a unit over its limit with the warning icon", () => {
    expect(markedTitleOf(overLimit, "ICP: 12 / 10")).toBe("$(warning) ICP: 12 / 10");
  });

  it("leaves the label of a unit under or at its limit", () => {
    expect(markedTitleOf(underLimit, "ICP: 4 / 10")).toBe("ICP: 4 / 10");
    expect(markedTitleOf(atLimit, "ICP: 10 / 10")).toBe("ICP: 10 / 10");
  });
});
