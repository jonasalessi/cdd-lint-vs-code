import type { ContentChange } from "./contentChange";
import type { CddOccurrence } from "./report";
import { shiftedLine } from "./shiftedLine";

export function shiftOccurrences(
  occurrences: readonly CddOccurrence[],
  change: ContentChange,
): CddOccurrence[] {
  return occurrences.flatMap((occurrence) => {
    const line = lineAfter(occurrence.line, change);
    return line === undefined ? [] : [{ ...occurrence, line }];
  });
}

// The lines of cdd are 1-based. The result undefined means that the line was removed.
export function lineAfter(line: number, change: ContentChange): number | undefined {
  const bufferLine = shiftedLine(line - 1, change);
  return bufferLine === undefined ? undefined : bufferLine + 1;
}
