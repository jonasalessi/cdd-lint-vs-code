import { relative } from "node:path";
import type { AnalysisNotifications, ConfigNotice } from "@app/analysis/analysisNotifications";
import { outputFileConfigured } from "@app/problems/configProblems";
import type { Problem } from "@app/problems/problem";
import {
  invalidBinaryNotice,
  outdatedBinaryNotice,
  unsupportedBinaryNotice,
} from "./binaryNotices";
import { showOnce, type Notice, type NoticeActions, type NotificationUi } from "./notice";
import type { NotifyOnce } from "./notifyOnce";

export type NotificationDependencies = {
  ui: NotificationUi;
  once: NotifyOnce;
  getBinaryPathSetting: () => string;
  notifyNoBinary: () => void;
  // False on a platform that has no prebuilt binary.
  canInstall: boolean;
};

export const openConfigurationAction = "Open Configuration";
export const showOutputAction = "Show Output";

// The notification table of plan section 3.11. No function waits for the answer of the user.
export function createAnalysisNotifications(
  dependencies: NotificationDependencies,
): AnalysisNotifications {
  return {
    noBinary: dependencies.notifyNoBinary,
    invalidBinary: (failureClass) =>
      showOnce(
        invalidBinaryNotice(failureClass, dependencies.getBinaryPathSetting()),
        dependencies,
      ),
    outdatedBinary: (binary) =>
      showOnce(outdatedBinaryNotice(binary, dependencies.canInstall), dependencies),
    unsupportedBinary: (binary) =>
      showOnce(unsupportedBinaryNotice(binary, dependencies.canInstall), dependencies),
    configNotValid: (notice, problem) =>
      showOnce(configNotValidNotice(notice, problem), dependencies),
    outputFileConfigured: (notice) => showOnce(outputFileNotice(notice), dependencies),
  };
}

// Trigger 5 for one configuration file.
export function resetConfigNotifications(once: NotifyOnce, configPath: string): void {
  once.reset(configNotValidKey(configPath));
  once.reset(outputFileKey(configPath));
}

function configNotValidNotice(notice: ConfigNotice, problem: Problem): Notice {
  const message = `The CDD configuration ${relativeConfigPath(notice)} is not valid: ${problem.message}`;
  return {
    key: configNotValidKey(notice.configPath),
    level: "error",
    problem: { ...problem, message },
    actions: {
      ...openConfigurationChoice(notice.configPath),
      [showOutputAction]: (ui) => ui.runCommand("cdd.showOutput"),
    },
  };
}

function outputFileNotice(notice: ConfigNotice): Notice {
  return {
    key: outputFileKey(notice.configPath),
    level: "warning",
    problem: outputFileConfigured.of(relativeConfigPath(notice)),
    actions: openConfigurationChoice(notice.configPath),
  };
}

export function openConfigurationChoice(configPath: string): NoticeActions {
  return { [openConfigurationAction]: (ui) => ui.openFile(configPath) };
}

function configNotValidKey(configPath: string): string {
  return `config-not-valid:${configPath}`;
}

function outputFileKey(configPath: string): string {
  return `output-file-configured:${configPath}`;
}

function relativeConfigPath(notice: ConfigNotice): string {
  return relative(notice.workspaceFolderPath, notice.configPath);
}
