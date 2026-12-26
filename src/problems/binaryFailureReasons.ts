import type { BinaryFailureClass } from "@app/binary/binaryFailureClass";
import { supportedRangeText } from "@app/binary/supportedRange";

export const reasonOfFailure: Record<BinaryFailureClass, string> = {
  "not-absolute": "the path is not absolute",
  "not-found": "the file does not exist",
  "not-executable": "the file cannot be executed",
  timeout: "the command `cdd version` did not end in time",
  "not-cdd": "the file is not the cdd binary",
  "unsupported-version": `the extension needs cdd ${supportedRangeText}`,
};
