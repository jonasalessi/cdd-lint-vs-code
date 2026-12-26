import type { BinaryResolution } from "@app/binary/binaryResolution";
import { configExists, noWorkspaceFolder } from "@app/problems/configProblems";
import { openConfigurationChoice } from "@app/status/analysisNotifications";
import {
  invalidBinaryNotice,
  noBinaryNotice,
  outdatedBinaryNotice,
  unsupportedBinaryNotice,
} from "@app/status/binaryNotices";
import type { NoticeContent } from "@app/status/notice";

// Why cdd init cannot run.

export type MissingBinary = Exclude<BinaryResolution, { kind: "resolved" }>;

export const noFolderNotice: NoticeContent = {
  level: "warning",
  problem: noWorkspaceFolder.of(),
  actions: {},
};

export function configExistsNotice(configPath: string): NoticeContent {
  return {
    level: "warning",
    problem: configExists.of(configPath),
    actions: openConfigurationChoice(configPath),
  };
}

export function missingBinaryNotice(binary: MissingBinary, settingValue: string): NoticeContent {
  switch (binary.kind) {
    case "invalid-binary":
      return invalidBinaryNotice(binary.failureClass, settingValue);
    case "outdated-binary":
      return outdatedBinaryNotice(binary, true);
    case "unsupported-binary":
      return unsupportedBinaryNotice(binary, true);
    case "no-binary":
      return noBinaryNotice();
  }
}
