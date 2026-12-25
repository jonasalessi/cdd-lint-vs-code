import type { DocumentRecord, RecordState } from "@app/analysis/documentRecord";
import { minimumVersionText } from "@app/binary/supportedRange";
import { measuredStatusOf } from "./measuredStatus";
import { information, warning, type StatusText } from "./statusValues";

export type StatusInput = {
  isSupported: boolean;
  isPipelineActive: boolean;
  isDirty: boolean;
  record: DocumentRecord | undefined;
};

const statusOfState: Record<RecordState, (record: DocumentRecord) => StatusText> = {
  measured: measuredStatusOf,
  "not-applicable": () => information("CDD: file not in the CDD configuration"),
  "no-config": () => information("CDD: no cdd.config.yaml", "cdd.createConfiguration"),
  "no-binary": () => warning("CDD: binary not found", "cdd.installBinary"),
  "invalid-binary": () => warning("CDD: configured binary not valid", "cdd.selectBinary"),
  "outdated-binary": outdatedStatusOf,
  "unsupported-binary": (record) =>
    warning(`CDD: cdd ${record.detail} is not supported`, "cdd.installBinary"),
  "output-file-configured": () =>
    warning("CDD: reporter.outputFile is not supported in the editor"),
  "unsupported-path": () => information("CDD: file not supported"),
  warning: (record) => warning(`CDD: ${record.detail ?? "analysis warning"}`),
  error: () => ({
    text: "CDD: analysis failed",
    severity: "error",
    busy: false,
    commandId: "cdd.showOutput",
  }),
};

// An installed binary does not replace the one in cdd.binaryPath.
function outdatedStatusOf({ detail, isConfiguredBinary }: DocumentRecord): StatusText {
  const commandId = isConfiguredBinary ? "cdd.selectBinary" : "cdd.installBinary";
  return warning(`CDD: update cdd ${detail} to ${minimumVersionText} or later`, commandId);
}

// The status table of plan section 3.11. The first row that applies wins.
export function statusText(input: StatusInput): StatusText {
  if (!input.isSupported) {
    return information("CDD: file not supported");
  }
  if (input.isPipelineActive) {
    return { ...information("CDD: analyzing"), busy: true };
  }
  if (input.record === undefined) {
    return information(input.isDirty ? "CDD: save the file to analyze" : "CDD: not analyzed");
  }
  return statusOfState[input.record.state](input.record);
}
