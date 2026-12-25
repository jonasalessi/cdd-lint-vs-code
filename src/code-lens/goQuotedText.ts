// The position after the quote that closes a string or a rune, from the position after the quote
// that opens it. It is -1 when the line does not close the text. A backslash escapes the character
// after it.
export function endOfQuotedText(line: string, quote: string, start: number): number {
  for (let position = start; position < line.length; position += 1) {
    if (line[position] === quote) {
      return position + 1;
    }
    if (line[position] === "\\") {
      position += 1;
    }
  }
  return -1;
}
