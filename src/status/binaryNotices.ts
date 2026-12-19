import type { BinaryFailureClass } from "@app/binary/binaryFailureClass";
import { supportedRangeText } from "@app/binary/supportedRange";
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

export function invalidBinaryNotice(
  failureClass: BinaryFailureClass,
  settingValue: string,
): Notice {
  return {
    key: `invalid-binary:${settingValue}`,
    level: "error",
    message: `The configured CDD binary is not valid: ${failureClass}.`,
    commandOfAction: {
      [selectBinaryAction]: selectBinaryCall,
      [openSettingsAction]: openSettingsCall,
    },
  };
}

// Without a prebuilt binary for the platform, there is nothing to install.
export function unsupportedBinaryNotice(binary: UnsupportedBinary, canInstall: boolean): Notice {
  const { binaryPath, versionToken } = binary;
  const installChoice: Notice["commandOfAction"] = canInstall
    ? { [installAction]: installCall }
    : {};
  return {
    key: `unsupported-binary:${binaryPath}:${versionToken}`,
    level: "error",
    message: `CDD ${versionToken} at ${binaryPath} is not supported. This extension needs cdd ${supportedRangeText}.`,
    commandOfAction: { ...installChoice, [selectBinaryAction]: selectBinaryCall },
  };
}
