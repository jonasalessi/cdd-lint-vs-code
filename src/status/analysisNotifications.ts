import { relative } from "node:path";
import type { AnalysisNotifications, ConfigNotice } from "@app/analysis/analysisDependencies";
import {
  invalidBinaryNotice,
  outdatedBinaryNotice,
  unsupportedBinaryNotice,
} from "./binaryNotices";
import { showOnce, type CommandCall, type Notice, type NotificationUi } from "./notice";
import type { NotifyOnce } from "./notifyOnce";

export type NotificationDependencies = {
  ui: NotificationUi;
  once: NotifyOnce;
  getBinaryPathSetting: () => string;
  notifyNoBinary: () => void;
  // False on a platform that has no prebuilt binary.
  canInstall: boolean;
};

export const showOutputAction = "Show Output";

const showOutputCall: CommandCall = { commandId: "cdd.showOutput", commandArguments: [] };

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
    configNotValid: (notice) => showOnce(configNotValidNotice(notice), dependencies),
    outputFileConfigured: (notice) => showOnce(outputFileNotice(notice), dependencies),
  };
}

// Trigger 5 for one configuration file.
export function resetConfigNotifications(once: NotifyOnce, configPath: string): void {
  once.reset(configNotValidKey(configPath));
  once.reset(outputFileKey(configPath));
}

function configNotValidNotice(notice: ConfigNotice): Notice {
  return {
    key: configNotValidKey(notice.configPath),
    level: "error",
    message: `The CDD configuration ${relativeConfigPath(notice)} is not valid.`,
    commandOfAction: { [showOutputAction]: showOutputCall },
  };
}

function outputFileNotice(notice: ConfigNotice): Notice {
  return {
    key: outputFileKey(notice.configPath),
    level: "warning",
    message: `CDD cannot analyze files in the editor while reporter.outputFile is set in ${relativeConfigPath(notice)}.`,
    commandOfAction: {},
  };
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
