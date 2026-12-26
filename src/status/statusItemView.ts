import * as vscode from "vscode";
import { statusCommandTitles, type StatusSeverity, type StatusText } from "./statusValues";

const severities: Record<StatusSeverity, vscode.LanguageStatusSeverity> = {
  information: vscode.LanguageStatusSeverity.Information,
  warning: vscode.LanguageStatusSeverity.Warning,
  error: vscode.LanguageStatusSeverity.Error,
};

export function showStatus(item: vscode.LanguageStatusItem, status: StatusText): void {
  const { commandId } = status;
  item.text = status.text;
  item.detail = status.detail;
  item.severity = severities[status.severity];
  item.busy = status.busy;
  item.command =
    commandId === undefined
      ? undefined
      : { command: commandId, title: statusCommandTitles[commandId] };
}
