import { isString, objectOf, optional } from "./jsonChecks";
import { parseJson } from "./parseJson";

// The error document that cdd writes on stdout in place of a report. The code is an entry of
// docs/errors.md of cdd-lint and never changes its meaning. A failure outside that list has none.
export type RunFailure = {
  code?: string;
  title?: string;
  message: string;
  hint?: string;
  docs_url?: string;
};

type ErrorDocument = { error: RunFailure };

const isErrorDocument = objectOf({
  error: objectOf({
    code: optional(isString),
    title: optional(isString),
    message: isString,
    hint: optional(isString),
    docs_url: optional(isString),
  }),
});

// The result undefined means that cdd did not explain the failure, for example after a crash.
export function parseFailure(stdout: string): RunFailure | undefined {
  const document = parseJson(stdout);
  return isErrorDocument(document) ? (document as ErrorDocument).error : undefined;
}
