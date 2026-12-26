import type { BinaryFailureClass } from "@app/binary/binaryFailureClass";
import type { OutdatedBinary } from "@app/binary/binaryResolution";
import type { UnsupportedBinary } from "@app/binary/validateBinary";
import { installAction, selectBinaryAction } from "@app/install/installMessages";
import {
  binaryNotFound,
  binaryNotSupported,
  binaryNotValid,
  binaryOutdated,
} from "@app/problems/binaryProblems";
import type { Notice, NoticeActions } from "./notice";

export const openSettingsAction = "Open Settings";

const selectChoice: NoticeActions = {
  [selectBinaryAction]: (ui) => ui.runCommand("cdd.selectBinary"),
};
const installChoice: NoticeActions = {
  [installAction]: (ui) => ui.runCommand("cdd.installBinary"),
};
const configuredChoices: NoticeActions = {
  ...selectChoice,
  [openSettingsAction]: (ui) => ui.runCommand("workbench.action.openSettings", "cdd.binaryPath"),
};

export function noBinaryNotice(): Notice {
  return {
    key: "no-binary",
    level: "warning",
    problem: binaryNotFound.of(),
    actions: discoveredChoices(true),
  };
}

export function invalidBinaryNotice(
  failureClass: BinaryFailureClass,
  settingValue: string,
): Notice {
  return {
    key: `invalid-binary:${settingValue}`,
    level: "error",
    problem: binaryNotValid.of(settingValue, failureClass),
    actions: configuredChoices,
  };
}

// An installed binary does not replace the one in cdd.binaryPath, so the user changes the setting.
export function outdatedBinaryNotice(binary: OutdatedBinary, canInstall: boolean): Notice {
  const { binaryPath, versionToken, isConfigured } = binary;
  return {
    key: `outdated-binary:${binaryPath}:${versionToken}`,
    level: "warning",
    problem: binaryOutdated.of(binaryPath, versionToken),
    actions: isConfigured ? configuredChoices : discoveredChoices(canInstall),
  };
}

export function unsupportedBinaryNotice(binary: UnsupportedBinary, canInstall: boolean): Notice {
  const { binaryPath, versionToken } = binary;
  return {
    key: `unsupported-binary:${binaryPath}:${versionToken}`,
    level: "error",
    problem: binaryNotSupported.of(binaryPath, versionToken),
    actions: discoveredChoices(canInstall),
  };
}

// Without a prebuilt binary for the platform, there is nothing to install.
function discoveredChoices(canInstall: boolean): NoticeActions {
  return canInstall ? { ...installChoice, ...selectChoice } : selectChoice;
}
