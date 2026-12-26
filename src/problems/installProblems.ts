import type { BinaryFailureClass } from "@app/binary/binaryFailureClass";
import { reasonOfFailure } from "./binaryFailureReasons";
import { defineProblem } from "./problem";

export const downloadFailed = defineProblem({
  code: "X4001",
  title: "Download failed",
  message: (reason: string) => reason,
  hint: "Check your connection to github.com and the proxy settings of VS Code, then retry.",
});

export const checksumNotEqual = defineProblem({
  code: "X4002",
  title: "Checksum of the download is wrong",
  message: (assetName: string) => `The SHA-256 of ${assetName} is not equal to the expected value.`,
  hint: "Retry. If it happens again, a proxy or another program changes the download.",
});

export const archiveNotValid = defineProblem({
  code: "X4003",
  title: "Archive is not valid",
  message: (reason: string) => reason,
  hint: "Report it to cdd-lint, and install cdd in another way.",
});

export const downloadedBinaryNotValid = defineProblem({
  code: "X4004",
  title: "Downloaded binary does not run",
  message: (failureClass: BinaryFailureClass) =>
    `The downloaded binary is not valid: ${reasonOfFailure[failureClass]}.`,
  hint: "Check that your security software does not block the file, then retry.",
});

export const installationFailed = defineProblem({
  code: "X4005",
  title: "Installation failed",
  message: (reason: string) => reason,
  hint: "Check that the disk has free space and that you can write to the storage folder of VS Code, then retry.",
});
