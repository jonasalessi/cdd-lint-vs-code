import type { CddOccurrence } from "@app/analysis/report";
import type { FunctionLineAt } from "./goFunctionLine";

// The points that one function holds. The line is 0-based.
export type FunctionShare = { line: number; points: number };

export function functionSharesOf(
  occurrences: readonly CddOccurrence[],
  functionLineAt: FunctionLineAt,
): FunctionShare[] {
  const pointsOfFunction = new Map<number, number>();
  for (const { line, points } of occurrences.filter(({ points }) => points > 0)) {
    addPoints(pointsOfFunction, functionLineAt(line - 1), points);
  }
  return sharesInLineOrder(pointsOfFunction);
}

function addPoints(
  pointsOfFunction: Map<number, number>,
  functionLine: number | undefined,
  points: number,
): void {
  if (functionLine !== undefined) {
    pointsOfFunction.set(functionLine, (pointsOfFunction.get(functionLine) ?? 0) + points);
  }
}

function sharesInLineOrder(pointsOfFunction: Map<number, number>): FunctionShare[] {
  const shares = [...pointsOfFunction].map(([line, points]) => ({ line, points }));
  return shares.sort((first, second) => first.line - second.line);
}
