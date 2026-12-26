export type StatusSeverity = "information" | "warning" | "error";

export type StatusCommandId =
  "cdd.createConfiguration" | "cdd.installBinary" | "cdd.selectBinary" | "cdd.showOutput";

export type StatusText = {
  text: string;
  // The next step and the code of the problem, next to the text.
  detail?: string;
  severity: StatusSeverity;
  busy: boolean;
  commandId?: StatusCommandId;
};

export const statusCommandTitles: Record<StatusCommandId, string> = {
  "cdd.createConfiguration": "Create Configuration",
  "cdd.installBinary": "Install",
  "cdd.selectBinary": "Select Binary",
  "cdd.showOutput": "Show Output",
};

export function information(text: string, commandId?: StatusCommandId): StatusText {
  return withCommand({ text, severity: "information", busy: false }, commandId);
}

export function warning(text: string, commandId?: StatusCommandId): StatusText {
  return withCommand({ text, severity: "warning", busy: false }, commandId);
}

function withCommand(status: StatusText, commandId: StatusCommandId | undefined): StatusText {
  return commandId === undefined ? status : { ...status, commandId };
}
