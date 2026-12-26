import { pinnedVersion } from "@app/binary/pinnedRelease";
import { installAction, selectBinaryAction } from "@app/install/installMessages";
import { noAssetProblem, selectAsset, type InstallHost } from "@app/install/selectAsset";
import { binaryNotFound } from "@app/problems/binaryProblems";
import { showOnce, type NotificationUi } from "./notice";
import type { NotifyOnce } from "./notifyOnce";

export type PromptStorage = {
  get: (key: string) => unknown;
  update: (key: string, value: boolean) => PromiseLike<void>;
};

export type InstallPrompt = {
  host: InstallHost;
  ui: NotificationUi;
  globalState: PromptStorage;
  startInstallation: () => void;
  selectBinary: () => void;
  once: NotifyOnce;
};

export const suppressInstallPromptKey = "cdd.suppressInstallPrompt";
export const notNowAction = "Not Now";
export const dontAskAgainAction = "Don't Ask Again";
export const installPromptMessage = `CDD binary not found. Install CDD ${pinnedVersion} from github.com? (${binaryNotFound.code})`;

const installPromptActions = [installAction, selectBinaryAction, notNowAction, dontAskAgainAction];
const noBinaryKey = "no-binary";

const runAction: Record<string, (prompt: InstallPrompt) => void> = {
  [installAction]: (prompt) => prompt.startInstallation(),
  [selectBinaryAction]: (prompt) => prompt.selectBinary(),
  [dontAskAgainAction]: (prompt) => void prompt.globalState.update(suppressInstallPromptKey, true),
};

// The two no-binary rows of the notification table of plan section 3.11.
export function notifyNoBinary(prompt: InstallPrompt): void {
  if (selectAsset(prompt.host) === undefined) {
    const problem = noAssetProblem(prompt.host);
    showOnce({ key: noBinaryKey, level: "warning", problem, actions: {} }, prompt);
  } else if (isPromptAllowed(prompt)) {
    prompt.once.show(noBinaryKey, () => void askToInstall(prompt));
  }
}

function isPromptAllowed(prompt: InstallPrompt): boolean {
  return prompt.globalState.get(suppressInstallPromptKey) !== true;
}

// The answer undefined means that the user closed the notification.
async function askToInstall(prompt: InstallPrompt): Promise<void> {
  const answer = await prompt.ui.showWarning(installPromptMessage, ...installPromptActions);
  if (answer !== undefined) {
    runAction[answer]?.(prompt);
  }
}
