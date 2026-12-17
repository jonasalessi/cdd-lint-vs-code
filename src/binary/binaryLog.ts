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
