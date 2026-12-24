// The mark that opened a raw string or a block comment, the two texts of Go that can go on in the
// next line. It is empty when none is open.
export type OpenMark = "" | "`" | "/*";

// Each text is matched whole, so that a mark inside another text opens nothing. The group is the
// mark of a text that the line does not close. Such a text, like a quote with no end, takes the
// rest of the line, so that no part of a long line is read again and again.
const goTexts =
  /\/\/.*|"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`[^`]*`|\/\*.*?\*\/|(?<open>`|\/\*).*/gs;

// What is open at the end of a line, from what is open at its start.
export function openMarkAfter(line: string, openAtStart: OpenMark): OpenMark {
  const lastText = [...`${openAtStart}${line}`.matchAll(goTexts)].at(-1);
  return (lastText?.groups?.open ?? "") as OpenMark;
}
