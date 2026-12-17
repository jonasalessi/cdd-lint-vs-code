import { describe, expect, it } from "vitest";
import { declaredUnitsOf } from "./declaredUnits";
import { documentUnitOf } from "./unitFixtures";

describe("declaredUnitsOf", () => {
  it("keeps the units declared in the document on its first to its last line", () => {
    const units = [
      documentUnitOf({ name: "First", line: 1 }),
      documentUnitOf({ name: "Last", line: 3 }),
    ];

    expect(declaredUnitsOf(units, 3).map((unit) => unit.name)).toEqual(["First", "Last"]);
  });

  it.each([0, 4])("skips a unit on line %i of a document of 3 lines", (line) => {
    expect(declaredUnitsOf([documentUnitOf({ line })], 3)).toEqual([]);
  });

  it("skips a unit declared in another file", () => {
    expect(declaredUnitsOf([documentUnitOf({ isDeclaredInDocument: false })], 3)).toEqual([]);
  });
});
