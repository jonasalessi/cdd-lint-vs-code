import { endOfQuotedText } from "./goQuotedText";

// The mark that opened a raw string or a block comment, the two texts of Go that can go on in the
// next line. It is empty when none is open.
export type OpenMark = "" | "`" | "/*";

const startMarks = /["'`]|\/[/*]/g;

// What is open at the end of a line, from what is open at its start. Each text is skipped whole, so
// that a mark inside another text opens nothing. Only the position is kept, because a line can have
// millions of characters.
export function openMarkAfter(line: string, openAtStart: OpenMark): OpenMark {
  let mark: string = openAtStart;
  let position = openAtStart === "" ? 0 : endOfText(line, openAtStart, 0);
  while (position !== -1) {
    startMarks.lastIndex = position;
    const start = startMarks.exec(line);
    if (start === null) {
      return "";
    }
    mark = start[0];
    position = endOfText(line, mark, startMarks.lastIndex);
  }
  return mark === "`" || mark === "/*" ? mark : "";
}

// The position after a text, from the position after its start mark. It is -1 when the text takes
// the rest of the line.
function endOfText(line: string, mark: string, start: number): number {
  switch (mark) {
    case "//":
      return -1;
    case "`":
      return endOfMark(line, "`", start);
    case "/*":
      return endOfMark(line, "*/", start);
    default:
      return endOfQuotedText(line, mark, start);
  }
}

function endOfMark(line: string, mark: string, start: number): number {
  const index = line.indexOf(mark, start);
  return index === -1 ? -1 : index + mark.length;
}
