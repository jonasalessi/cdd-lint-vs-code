import type { RunFailure } from "./runFailure";

export type FailureOutcome = "not-applicable" | "config-error" | "failed";

const configInvalidCode = "E1002";
const invalidUsageCode = "E1003";

// These failures have no code of their own. A file outside the project is invalid usage, as is a
// wrong flag, and the other two have no code.
const notApplicableTexts = [
  "is excluded by the configuration",
  "no configured language claims this file",
  "the directory of the configuration",
];

export function classifyFailure(failure: RunFailure | undefined): FailureOutcome {
  if (failure?.code === configInvalidCode) {
    return "config-error";
  }
  return failure !== undefined && isNotApplicable(failure) ? "not-applicable" : "failed";
}

// True when cdd explained a failure that the extension did not cause, for example a source file or
// a configuration that was deleted during the run. The extension chose the flags, so invalid usage
// means that this cdd does not accept them.
export function isInputError(failure: RunFailure | undefined): boolean {
  return failure !== undefined && failure.code !== invalidUsageCode;
}

function isNotApplicable({ code, message }: RunFailure): boolean {
  const canBeNotApplicable = code === undefined || code === invalidUsageCode;
  return canBeNotApplicable && notApplicableTexts.some((text) => message.includes(text));
}
