import type { CddOccurrence } from "./report";

// The first line that adds a point, or 0 when no line does.
export function firstScoredLineOf(occurrences: readonly CddOccurrence[]): number {
  const scoredLines = occurrences.filter(({ points }) => points > 0).map(({ line }) => line);
  return scoredLines.length === 0 ? 0 : Math.min(...scoredLines);
}
