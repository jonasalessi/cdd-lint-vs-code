import type { DocumentRecord, RecordState } from "@app/analysis/documentRecord";
import {
  binaryNotFound,
  binaryNotSupported,
  binaryNotValid,
  binaryOutdated,
} from "@app/problems/binaryProblems";
import { outputFileConfigured } from "@app/problems/configProblems";
import { plainText, statusDetailOf } from "@app/problems/problemText";
import { fileNotMeasured, pathWithComma } from "@app/problems/runProblems";
import type { StatusText } from "./statusValues";

type StepAndCode = Parameters<typeof statusDetailOf>[0];

const problemOfState: Partial<Record<RecordState, StepAndCode>> = {
  "no-binary": binaryNotFound,
  "invalid-binary": binaryNotValid,
  "outdated-binary": binaryOutdated,
  "unsupported-binary": binaryNotSupported,
  "output-file-configured": outputFileConfigured,
  "unsupported-path": pathWithComma,
  warning: fileNotMeasured,
};

// The Output Channel has the complete text of the problem.
export function failedStatusOf({ problem }: DocumentRecord): StatusText {
  return {
    text: `CDD: ${plainText(problem?.title ?? "analysis failed")}`,
    severity: "error",
    busy: false,
    commandId: "cdd.showOutput",
  };
}

// Adds the next step to the status of a record that has a problem.
export function withNextStep(status: StatusText, record: DocumentRecord): StatusText {
  const problem = record.problem ?? problemOfState[record.state];
  return problem === undefined ? status : { ...status, detail: statusDetailOf(problem) };
}
