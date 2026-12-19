import * as vscode from "vscode";
import type { AnalysisNotifications } from "@app/analysis/analysisDependencies";
import { readBinaryPathSetting } from "@app/binary/binaryPathSetting";
import { startInstallation } from "@app/install/installFlow";
import type { InstallFlow } from "@app/install/installTypes";
import { selectAsset } from "@app/install/selectAsset";
import { createAnalysisNotifications } from "./analysisNotifications";
import type { NotificationUi } from "./notice";
import { notifyNoBinary } from "./installPrompt";
import type { NotifyOnce } from "./notifyOnce";

export type NotificationModules = {
  globalState: vscode.Memento;
  installFlow: InstallFlow;
  once: NotifyOnce;
};

// The message functions are read at each call, so that an extension-host test can replace them.
const notificationUi: NotificationUi = {
  showWarning: (message, ...actions) => vscode.window.showWarningMessage(message, ...actions),
  showError: (message, ...actions) => vscode.window.showErrorMessage(message, ...actions),
  runCommand: (commandId, ...commandArguments) =>
    void vscode.commands.executeCommand(commandId, ...commandArguments),
};

export function createNotifications(modules: NotificationModules): AnalysisNotifications {
  const { globalState, installFlow, once } = modules;
  const installPrompt = {
    host: { platform: installFlow.platform, arch: installFlow.arch },
    showWarning: notificationUi.showWarning,
    globalState,
    startInstallation: () => void startInstallation(installFlow),
    selectBinary: installFlow.ui.selectBinary,
    once,
  };
  return createAnalysisNotifications({
    ui: notificationUi,
    once,
    getBinaryPathSetting: readBinaryPathSetting,
    notifyNoBinary: () => notifyNoBinary(installPrompt),
    canInstall: selectAsset(installPrompt.host) !== undefined,
  });
}
