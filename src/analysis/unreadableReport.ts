import { isInputError } from "./classifyErrorLine";
import type { ClassifiedRun } from "./describeRun";

// True when the run shows that the extension cannot read what this cdd writes. A run that was
// stopped, or that did not start, has no exit code. An input error does not concern the report.
export function hasUnreadableReport({ request, result, outcome }: ClassifiedRun): boolean {
  const endedWithFailure = outcome.kind === "failed" && result.exitCode !== null;
  return endedWithFailure && !isInputError(result.stderr, request.relativePath);
}
