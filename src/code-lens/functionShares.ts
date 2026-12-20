import type { CddOccurrence } from "@app/analysis/report";
import { goFunctionLineOf, type LineTextAt } from "./goFunctionLine";

// The points that one function holds. The line is 0-based.
export type FunctionShare = { line: number; points: number };

export function functionSharesOf(
  occurrences: readonly CddOccurrence[],
  lineTextAt: LineTextAt,
): FunctionShare[] {
  const pointsOfFunction = new Map<number, number>();
  for (const { line, points } of occurrences.filter(({ points }) => points > 0)) {
    const functionLine = goFunctionLineOf(line - 1, lineTextAt);
    if (functionLine !== undefined) {
      pointsOfFunction.set(functionLine, (pointsOfFunction.get(functionLine) ?? 0) + points);
    }
  }
  return sharesInLineOrder(pointsOfFunction);
}

function sharesInLineOrder(pointsOfFunction: Map<number, number>): FunctionShare[] {
  const shares = [...pointsOfFunction].map(([line, points]) => ({ line, points }));
  return shares.sort((first, second) => first.line - second.line);
}
