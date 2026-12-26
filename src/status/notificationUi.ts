import * as vscode from "vscode";
import { showNotice, type NoticeContent, type NotificationUi } from "./notice";

// The message functions are read at each call, so that an extension-host test can replace them.
export const notificationUi: NotificationUi = {
  showWarning: (message, ...actions) => vscode.window.showWarningMessage(message, ...actions),
  showError: (message, ...actions) => vscode.window.showErrorMessage(message, ...actions),
  runCommand: (commandId, ...commandArguments) =>
    void vscode.commands.executeCommand(commandId, ...commandArguments),
  openFile: (path) => void vscode.window.showTextDocument(vscode.Uri.file(path)),
  openLink: (url) => void vscode.env.openExternal(vscode.Uri.parse(url)),
};

// For the answer to a command, which shows its problem each time.
export function showProblem(content: NoticeContent): void {
  void showNotice(content, notificationUi);
}
