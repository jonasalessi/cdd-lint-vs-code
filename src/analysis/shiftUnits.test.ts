import { describe, expect, it } from "vitest";
import type { DocumentUnit } from "./documentUnits";
import type { ContentChange } from "./contentChange";
import { shiftUnits } from "./shiftUnits";
import { documentUnitOf } from "./unitFixtures";

const unitBufferLine = 2;

function unitOnBufferLine(bufferLine: number, name = "Order"): DocumentUnit {
  return documentUnitOf({ name, line: bufferLine + 1, col: 1 });
}

function change(start: [number, number], end: [number, number], text: string): ContentChange {
  return {
    start: { line: start[0], character: start[1] },
    end: { line: end[0], character: end[1] },
    text,
  };
}

function insertion(line: number, character: number, text: string): ContentChange {
  return change([line, character], [line, character], text);
}

function bufferLinesAfter(...changes: ContentChange[]): number[] {
  return shiftUnits([unitOnBufferLine(unitBufferLine)], changes).map((unit) => unit.line - 1);
}

describe("shiftUnits", () => {
  it("moves the unit down when a line is added above it", () => {
    expect(bufferLinesAfter(insertion(0, 0, "// note\n"))).toEqual([3]);
  });

  it("moves the unit up when a line is removed above it", () => {
    expect(bufferLinesAfter(change([1, 0], [2, 0], ""))).toEqual([1]);
  });

  it("moves the unit down when a line break is added at column 0 of its line", () => {
    expect(bufferLinesAfter(insertion(2, 0, "\n"))).toEqual([3]);
  });

  it("keeps the unit when a line break is added at the end of its line", () => {
    expect(bufferLinesAfter(insertion(2, 14, "\n"))).toEqual([2]);
  });

  it("keeps the unit when text is typed in its line", () => {
    expect(bufferLinesAfter(insertion(2, 0, "export "))).toEqual([2]);
    expect(bufferLinesAfter(insertion(2, 5, "x"))).toEqual([2]);
  });

  it("removes the unit when its line is removed", () => {
    expect(bufferLinesAfter(change([2, 0], [3, 0], ""))).toEqual([]);
  });

  it("removes the unit when a range that starts above it ends inside its line", () => {
    expect(bufferLinesAfter(change([1, 4], [2, 3], ""))).toEqual([]);
  });

  it("keeps the unit when the edit is below it", () => {
    expect(bufferLinesAfter(insertion(4, 0, "\n\n"))).toEqual([2]);
    expect(bufferLinesAfter(change([3, 0], [5, 0], ""))).toEqual([2]);
  });

  it("applies one event with two changes, one above and one below the unit", () => {
    const above = insertion(0, 0, "// one\n// two\n");
    const below = insertion(5, 0, "// three\n");

    expect(bufferLinesAfter(above, below)).toEqual([4]);
    expect(bufferLinesAfter(below, above)).toEqual([4]);
  });

  it("counts a Windows line break as one line break", () => {
    expect(bufferLinesAfter(insertion(0, 0, "a\r\nb\r\n"))).toEqual([4]);
  });

  it("changes only the line of a unit and does not change its input", () => {
    const units = [unitOnBufferLine(2, "Order"), unitOnBufferLine(6, "Invoice")];

    const shifted = shiftUnits(units, [insertion(4, 0, "\n")]);

    expect(shifted).toEqual([unitOnBufferLine(2, "Order"), unitOnBufferLine(7, "Invoice")]);
    expect(units[1]?.line).toBe(7);
  });
});

describe("shiftUnits with occurrences", () => {
  function pointsOnLine(line: number) {
    return {
      item: "loop",
      path: "a.go",
      line,
      col: 1,
      end_line: line,
      end_col: 2,
      count: 1,
      points: 1,
    };
  }

  const visiting = documentUnitOf({
    line: 3,
    isDeclaredInDocument: false,
    occurrences: [pointsOnLine(3), pointsOnLine(6)],
  });

  function occurrenceLinesAfter(unit: DocumentUnit, edited: ContentChange): number[] {
    const [shifted] = shiftUnits([unit], [edited]);
    return (shifted?.occurrences ?? []).map((occurrence) => occurrence.line);
  }

  it("moves the occurrences with the lines that are added above them", () => {
    expect(occurrenceLinesAfter(visiting, insertion(0, 0, "// note\n"))).toEqual([4, 7]);
  });

  it("drops an occurrence whose line is removed", () => {
    expect(occurrenceLinesAfter(visiting, change([5, 0], [6, 0], ""))).toEqual([3]);
  });

  it("keeps a unit declared elsewhere when the line of its first point is removed", () => {
    const [shifted] = shiftUnits([visiting], [change([1, 1], [3, 0], "")]);

    expect(shifted).toMatchObject({ line: 4 });
  });

  it("gives line 0 to a unit declared elsewhere whose points are all removed", () => {
    const [shifted] = shiftUnits([visiting], [change([1, 1], [8, 0], "")]);

    expect(shifted).toMatchObject({ line: 0, occurrences: [] });
  });

  it.each(["outside_types", "methods"])(
    "moves a unit of kind %s to its first scored line when its line is removed",
    (kind) => {
      const group = { ...visiting, kind, isDeclaredInDocument: true };

      const shifted = shiftUnits([group], [change([2, 0], [4, 0], "")]);

      expect(shifted).toEqual([
        { ...group, line: 4, occurrences: [{ ...pointsOnLine(6), line: 4 }] },
      ]);
    },
  );

  it("keeps the unit of a whole file on line 1 when line 1 is removed", () => {
    const file = { ...visiting, kind: "file", isDeclaredInDocument: true, line: 1 };

    const [shifted] = shiftUnits([file], [change([0, 0], [1, 0], "")]);

    expect(shifted).toMatchObject({ kind: "file", line: 1 });
    expect(occurrenceLinesAfter(file, change([0, 0], [1, 0], ""))).toEqual([2, 5]);
  });

  it.each([
    { state: "with no points", occurrences: [], edited: change([0, 0], [1, 0], "") },
    {
      state: "whose points are all removed",
      occurrences: visiting.occurrences,
      edited: change([0, 0], [8, 0], ""),
    },
  ])("keeps the unit of a whole file $state on line 1", ({ occurrences, edited }) => {
    const file = { ...visiting, kind: "file", isDeclaredInDocument: true, line: 1, occurrences };

    expect(shiftUnits([file], [edited])).toEqual([{ ...file, occurrences: [] }]);
  });

  it.each(["outside_types", "methods"])(
    "removes a unit of kind %s when its line and all its points are removed",
    (kind) => {
      const unit = { ...visiting, kind, isDeclaredInDocument: true };

      expect(shiftUnits([unit], [change([1, 1], [8, 0], "")])).toEqual([]);
    },
  );
});
