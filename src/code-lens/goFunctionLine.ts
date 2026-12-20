export type LineTextAt = (line: number) => string;

// The 0-based line of the function that holds a 0-based line. undefined means that the nearest
// declaration above the line is not a function.
export type FunctionLineAt = (line: number) => number | undefined;

// gofmt puts a top-level declaration at the start of its line.
const declarationStart = /^(func|type|var|const)\b/;

// The document is read forward, once for each line and as far as the highest line asked, so the
// cost does not grow with the length of the functions or with the number of units that ask.
export function goFunctionLinesOf(lineTextAt: LineTextAt): FunctionLineAt {
  const functionLines: (number | undefined)[] = [];
  return (line) => {
    for (let next = functionLines.length; next <= line; next += 1) {
      const previous = functionLines[functionLines.length - 1];
      functionLines.push(functionLineOf(next, previous, lineTextAt));
    }
    return functionLines[line];
  };
}

// A declaration starts a function or ends the one above it. Any other line stays in the one above.
function functionLineOf(
  line: number,
  previous: number | undefined,
  lineTextAt: LineTextAt,
): number | undefined {
  const declaration = declarationStart.exec(lineTextAt(line));
  if (declaration === null) {
    return previous;
  }
  return declaration[1] === "func" ? line : undefined;
}
