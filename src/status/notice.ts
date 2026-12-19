import type { MessageFunction } from "./installPrompt";
import type { NotifyOnce } from "./notifyOnce";

export type NotificationUi = {
  showWarning: MessageFunction;
  showError: MessageFunction;
  runCommand: (commandId: string, ...commandArguments: string[]) => void;
};

export type CommandCall = { commandId: string; commandArguments: string[] };

export type Notice = {
  key: string;
  level: "warning" | "error";
  message: string;
  commandOfAction: Record<string, CommandCall>;
};

export type NoticeDisplay = { ui: NotificationUi; once: NotifyOnce };

// Shows the notice one time for its key. It does not wait for the answer of the user.
export function showOnce(notice: Notice, display: NoticeDisplay): void {
  display.once.show(notice.key, () => void showAndRunAction(notice, display.ui));
}

async function showAndRunAction(notice: Notice, ui: NotificationUi): Promise<void> {
  const show = notice.level === "error" ? ui.showError : ui.showWarning;
  const answer = await show(notice.message, ...Object.keys(notice.commandOfAction));
  const call = answer === undefined ? undefined : notice.commandOfAction[answer];
  if (call !== undefined) {
    ui.runCommand(call.commandId, ...call.commandArguments);
  }
}
