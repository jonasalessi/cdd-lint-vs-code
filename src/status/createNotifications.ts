import type * as vscode from "vscode";
import type { AnalysisNotifications } from "@app/analysis/analysisNotifications";
import { readBinaryPathSetting } from "@app/binary/binaryPathSetting";
import { startInstallation } from "@app/install/installFlow";
import type { InstallFlow } from "@app/install/installTypes";
import { selectAsset } from "@app/install/selectAsset";
import { createAnalysisNotifications } from "./analysisNotifications";
import { notifyNoBinary } from "./installPrompt";
import { notificationUi } from "./notificationUi";
import type { NotifyOnce } from "./notifyOnce";

export type NotificationModules = {
  globalState: vscode.Memento;
  installFlow: InstallFlow;
  once: NotifyOnce;
};

export function createNotifications(modules: NotificationModules): AnalysisNotifications {
  const { globalState, installFlow, once } = modules;
  const installPrompt = {
    host: { platform: installFlow.platform, arch: installFlow.arch },
    ui: notificationUi,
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
