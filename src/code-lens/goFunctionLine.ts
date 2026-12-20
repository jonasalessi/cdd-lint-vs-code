export type LineTextAt = (line: number) => string;

// gofmt puts a top-level declaration at the start of its line.
const declarationStart = /^(func|type|var|const)\b/;

// The 0-based line of the function that holds `line`. undefined means that the nearest declaration
// above the line is not a function.
export function goFunctionLineOf(line: number, lineTextAt: LineTextAt): number | undefined {
  for (let candidate = line; candidate >= 0; candidate -= 1) {
    const declaration = declarationStart.exec(lineTextAt(candidate));
    if (declaration !== null) {
      return declaration[1] === "func" ? candidate : undefined;
    }
  }
  return undefined;
}
