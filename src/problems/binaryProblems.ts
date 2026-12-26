import type { BinaryFailureClass } from "@app/binary/binaryFailureClass";
import { minimumVersionText, supportedRangeText } from "@app/binary/supportedRange";
import { reasonOfFailure } from "./binaryFailureReasons";
import { defineProblem } from "./problem";

export const binaryNotFound = defineProblem({
  code: "X2001",
  title: "CDD binary not found",
  message: () => "No valid cdd binary is on PATH, and no managed binary is installed.",
  hint: "Install the managed binary, or select a cdd binary.",
});

export const binaryNotValid = defineProblem({
  code: "X2002",
  title: "CDD binary is not valid",
  message: (binaryPath: string, failureClass: BinaryFailureClass) =>
    `The CDD binary ${binaryPath} is not valid: ${reasonOfFailure[failureClass]}.`,
  hint: "Select another binary, or clear cdd.binaryPath to find cdd automatically.",
});

export const binaryOutdated = defineProblem({
  code: "X2003",
  title: "CDD binary is too old",
  message: (binaryPath: string, versionToken: string) =>
    `CDD Lint no longer supports versions earlier than ${minimumVersionText}, ` +
    `and you have ${versionToken} at ${binaryPath}.`,
  hint: "Please update cdd to see your ICP scores.",
});

export const binaryNotSupported = defineProblem({
  code: "X2004",
  title: "CDD binary is too new",
  message: (binaryPath: string, versionToken: string) =>
    `CDD ${versionToken} at ${binaryPath} is not supported. ` +
    `This extension needs cdd ${supportedRangeText}.`,
  hint: "Install the managed binary, select another binary, or update the extension.",
});

export const noPrebuiltBinary = defineProblem({
  code: "X2005",
  title: "No prebuilt CDD binary for this platform",
  message: (platform: string) => `No prebuilt CDD binary exists for ${platform}.`,
  hint: 'Install it with "go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest", then run "CDD: Select Binary".',
});
