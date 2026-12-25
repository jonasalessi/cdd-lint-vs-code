import type { BinaryFailureClass } from "@app/binary/binaryFailureClass";
import type { OutdatedBinary } from "@app/binary/binaryResolution";
import { minimumVersionText, supportedRangeText } from "@app/binary/supportedRange";
import type { UnsupportedBinary } from "@app/binary/validateBinary";
import { installAction, selectBinaryAction } from "@app/install/installMessages";
import type { CommandCall, Notice } from "./notice";

export const openSettingsAction = "Open Settings";

const selectBinaryCall: CommandCall = { commandId: "cdd.selectBinary", commandArguments: [] };
const installCall: CommandCall = { commandId: "cdd.installBinary", commandArguments: [] };
const openSettingsCall: CommandCall = {
  commandId: "workbench.action.openSettings",
  commandArguments: ["cdd.binaryPath"],
};

const configuredChoices: Notice["commandOfAction"] = {
  [selectBinaryAction]: selectBinaryCall,
  [openSettingsAction]: openSettingsCall,
};

export function invalidBinaryNotice(
  failureClass: BinaryFailureClass,
  settingValue: string,
): Notice {
  return {
    key: `invalid-binary:${settingValue}`,
    level: "error",
    message: `The configured CDD binary is not valid: ${failureClass}.`,
    commandOfAction: configuredChoices,
  };
}

// An installed binary does not replace the one in cdd.binaryPath, so the user changes the setting.
export function outdatedBinaryNotice(binary: OutdatedBinary, canInstall: boolean): Notice {
  const { binaryPath, versionToken, isConfigured } = binary;
  return {
    key: `outdated-binary:${binaryPath}:${versionToken}`,
    level: "warning",
    message:
      `Please update cdd to see your ICP scores. CDD Lint no longer supports versions earlier ` +
      `than ${minimumVersionText}, and you have ${versionToken} at ${binaryPath}.`,
    commandOfAction: isConfigured ? configuredChoices : discoveredChoices(canInstall),
  };
}

export function unsupportedBinaryNotice(binary: UnsupportedBinary, canInstall: boolean): Notice {
  const { binaryPath, versionToken } = binary;
  return {
    key: `unsupported-binary:${binaryPath}:${versionToken}`,
    level: "error",
    message: `CDD ${versionToken} at ${binaryPath} is not supported. This extension needs cdd ${supportedRangeText}.`,
    commandOfAction: discoveredChoices(canInstall),
  };
}

// Without a prebuilt binary for the platform, there is nothing to install.
function discoveredChoices(canInstall: boolean): Notice["commandOfAction"] {
  const selectChoice = { [selectBinaryAction]: selectBinaryCall };
  return canInstall ? { [installAction]: installCall, ...selectChoice } : selectChoice;
}
