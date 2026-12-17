import { arrayOf, isBoolean, isNumber, isString, objectOf, oneOf, optional } from "./jsonChecks";
import type { CddReport } from "./report";

// Validation covers only the fields that the extension reads (plan section 3.7).
const isItem = objectOf({ id: isString, count: isNumber, points: isNumber, subtotal: isNumber });

const isOccurrence = objectOf({
  item: isString,
  path: isString,
  line: isNumber,
  col: isNumber,
  end_line: isNumber,
  end_col: isNumber,
  count: isNumber,
  points: isNumber,
});

const isUnit = objectOf({
  name: isString,
  kind: isString,
  files: arrayOf(isString),
  line: isNumber,
  total: isNumber,
  limit: isNumber,
  status: oneOf(["ok", "at_limit", "violation"]),
  items: arrayOf(isItem),
  occurrences: optional(arrayOf(isOccurrence)),
});

const isFile = objectOf({
  path: isString,
  units: arrayOf(isUnit),
  warnings: optional(arrayOf(isString)),
});

const isReport = objectOf({ partial: isBoolean, blocked: isBoolean, files: arrayOf(isFile) });

export function parseReport(stdout: string): CddReport | undefined {
  const candidate = parseJson(stdout);
  return isReport(candidate) ? (candidate as CddReport) : undefined;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}
