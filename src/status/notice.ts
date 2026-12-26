import type { Problem } from "@app/problems/problem";
import { learnMoreAction, noticeTextOf } from "@app/problems/problemText";
import type { NotifyOnce } from "./notifyOnce";

export type MessageFunction = (
  message: string,
  ...actions: string[]
) => PromiseLike<string | undefined>;

export type NotificationUi = {
  showWarning: MessageFunction;
  showError: MessageFunction;
  runCommand: (commandId: string, ...commandArguments: string[]) => void;
  openFile: (path: string) => void;
  openLink: (url: string) => void;
};

export type NoticeActions = Record<string, (ui: NotificationUi) => void>;

export type NoticeContent = {
  level: "warning" | "error";
  problem: Problem;
  actions: NoticeActions;
};

export type Notice = NoticeContent & { key: string };

export type NoticeDisplay = { ui: NotificationUi; once: NotifyOnce };

// Shows the notice one time for its key. It does not wait for the answer of the user.
export function showOnce(notice: Notice, display: NoticeDisplay): void {
  display.once.show(notice.key, () => void showNotice(notice, display.ui));
}

export async function showNotice(content: NoticeContent, ui: NotificationUi): Promise<void> {
  const { level, problem, actions } = content;
  const show = level === "error" ? ui.showError : ui.showWarning;
  const answer = await show(noticeTextOf(problem), ...Object.keys(actions), learnMoreAction);
  if (answer === learnMoreAction) {
    ui.openLink(problem.docsUrl);
  } else if (answer !== undefined) {
    actions[answer]?.(ui);
  }
}
