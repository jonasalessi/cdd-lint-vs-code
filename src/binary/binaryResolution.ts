import type { BinaryFailureClass } from "./binaryFailureClass";
import { firstUnsupportedOf, newerReleaseOf } from "./unsupportedRelease";
import type { BinaryValidation, UnsupportedBinary } from "./validateBinary";

// The version of a binary in use that is newer than the supported range.
export type UntestedVersion = { versionToken: string; isConfigured: boolean };

export type ResolvedBinary = { kind: "resolved"; binaryPath: string; untested?: UntestedVersion };

export type BinaryResolution =
  | ResolvedBinary
  | { kind: "invalid-binary"; failureClass: BinaryFailureClass }
  | ({ kind: "unsupported-binary" } & UnsupportedBinary)
  | { kind: "no-binary" };

export function resolutionOfConfigured(validation: BinaryValidation): BinaryResolution {
  if (validation.isValid) {
    return { kind: "resolved", binaryPath: validation.binaryPath };
  }
  const newer = newerReleaseOf(validation);
  return newer === undefined
    ? { kind: "invalid-binary", failureClass: validation.failureClass }
    : untestedBinary(newer, true);
}

// The result of a discovery in which no candidate is valid. The first newer release is used.
export function resolutionOfRejected(rejected: readonly BinaryValidation[]): BinaryResolution {
  const newer = rejected.map(newerReleaseOf).find((binary) => binary !== undefined);
  if (newer !== undefined) {
    return untestedBinary(newer, false);
  }
  const unsupported = firstUnsupportedOf(rejected);
  return unsupported === undefined
    ? { kind: "no-binary" }
    : { kind: "unsupported-binary", ...unsupported };
}

function untestedBinary(binary: UnsupportedBinary, isConfigured: boolean): ResolvedBinary {
  const { binaryPath, versionToken } = binary;
  return { kind: "resolved", binaryPath, untested: { versionToken, isConfigured } };
}
