import type { ContentChange } from "./contentChange";

const lineBreakPattern = /\r\n|\r|\n/g;

// The rules of plan section 3.9. The result undefined means that the unit line was removed.
export function shiftedLine(unitLine: number, change: ContentChange): number | undefined {
  if (endsBeforeLine(change, unitLine)) {
    return unitLine + lineDelta(change);
  }
  const keepsLine = startsAfterLineStart(change, unitLine) || staysInOneLine(change);
  return keepsLine ? unitLine : undefined;
}

function endsBeforeLine(change: ContentChange, unitLine: number): boolean {
  const { end } = change;
  return end.line < unitLine || (end.line === unitLine && end.character === 0);
}

function startsAfterLineStart(change: ContentChange, unitLine: number): boolean {
  const { start } = change;
  return start.line > unitLine || (start.line === unitLine && start.character > 0);
}

function staysInOneLine(change: ContentChange): boolean {
  return change.start.line === change.end.line && lineBreaks(change.text) === 0;
}

function lineDelta(change: ContentChange): number {
  return lineBreaks(change.text) - (change.end.line - change.start.line);
}

function lineBreaks(text: string): number {
  return text.match(lineBreakPattern)?.length ?? 0;
}
