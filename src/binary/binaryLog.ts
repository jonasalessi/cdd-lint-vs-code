import type { BinaryResolution } from "./binaryResolution";
import { supportedRangeText } from "./supportedRange";
import type { BinaryValidation } from "./validateBinary";

export type BinaryLog = {
  info: (message: string) => void;
  warn: (message: string) => void;
};

export function logValidation(log: BinaryLog, subject: string, validation: BinaryValidation): void {
  if (!validation.isValid) {
    log.info(`${subject}: ${validation.failureClass}`);
  } else if (validation.isDevBuild) {
    log.warn(`${subject} is a development build: ${validation.versionToken}`);
  } else {
    log.info(`${subject}: valid, ${validation.versionToken}`);
  }
}

export function logUntestedBinary(log: BinaryLog, resolution: BinaryResolution): void {
  if (resolution.kind === "resolved" && resolution.untested !== undefined) {
    log.warn(
      `The extension uses ${resolution.binaryPath}, but cdd ${resolution.untested.versionToken} ` +
        `is newer than the tested range: ${supportedRangeText}`,
    );
  }
}
