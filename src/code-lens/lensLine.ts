import type { DocumentUnit } from "@app/analysis/documentUnits";

export type LineTextAt = (line: number) => string;

// 0-based. Only Go gives code to a type of another file, and that code is a method. Its score goes
// above the method, not above the first line in it that adds a point.
export function lensLineOf(unit: DocumentUnit, lineTextAt: LineTextAt): number {
  const unitLine = unit.line - 1;
  return unit.isDeclaredInDocument ? unitLine : funcLineAbove(unitLine, lineTextAt);
}

// gofmt puts the `func` of a method at the start of its line.
function funcLineAbove(line: number, lineTextAt: LineTextAt): number {
  for (let candidate = line; candidate >= 0; candidate -= 1) {
    if (lineTextAt(candidate).startsWith("func ")) {
      return candidate;
    }
  }
  return line;
}
