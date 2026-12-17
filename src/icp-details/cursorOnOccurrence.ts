import type { CddOccurrence } from "@app/analysis/report";

export type Cursor = {
  // 0-based line and UTF-16 character of the document.
  line: number;
  character: number;
  lineText: string;
};

// An occurrence of more than one line covers a full block, for example the body of a loop.
// Only its first line is its hover zone, so that the body does not repeat the hover of the loop.
export function isCursorOnOccurrence(cursor: Cursor, occurrence: CddOccurrence): boolean {
  const column = byteColumnOf(cursor);
  const isOnFirstLine = cursor.line + 1 === occurrence.line && column >= occurrence.col;
  const endsOnFirstLine = occurrence.end_line === occurrence.line;
  return isOnFirstLine && (!endsOnFirstLine || column < occurrence.end_col);
}

// The report counts a 1-based column in UTF-8 bytes, and VS Code counts a character in UTF-16 units.
function byteColumnOf(cursor: Cursor): number {
  const textBeforeCursor = cursor.lineText.slice(0, cursor.character);
  return Buffer.byteLength(textBeforeCursor, "utf8") + 1;
}
