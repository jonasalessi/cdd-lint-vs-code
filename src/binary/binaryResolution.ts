import type { BinaryFailureClass } from "./binaryFailureClass";
import { newerReleaseOf, outdatedReleaseOf } from "./unsupportedRelease";
import type { BinaryValidation, UnsupportedBinary } from "./validateBinary";

// The version of a binary in use that is newer than the supported range.
export type UntestedVersion = { versionToken: string; isConfigured: boolean };

export type ResolvedBinary = { kind: "resolved"; binaryPath: string; untested?: UntestedVersion };

// The user must update this binary before the extension can use it.
export type OutdatedBinary = UnsupportedBinary & { isConfigured: boolean };

export type BinaryResolution =
  | ResolvedBinary
  | { kind: "invalid-binary"; failureClass: BinaryFailureClass }
  | ({ kind: "outdated-binary" } & OutdatedBinary)
  | ({ kind: "unsupported-binary" } & UnsupportedBinary)
  | { kind: "no-binary" };

export function resolutionOfConfigured(validation: BinaryValidation): BinaryResolution {
  if (validation.isValid) {
    return { kind: "resolved", binaryPath: validation.binaryPath };
  }
  return (
    resolutionOfRelease([validation], true) ?? {
      kind: "invalid-binary",
      failureClass: validation.failureClass,
    }
  );
}

// The result of a discovery in which no candidate is valid.
export function resolutionOfRejected(rejected: readonly BinaryValidation[]): BinaryResolution {
  return resolutionOfRelease(rejected, false) ?? { kind: "no-binary" };
}

// The first newer release is used. Without one, the first outdated release is the one that the
// user expects.
function resolutionOfRelease(
  rejected: readonly BinaryValidation[],
  isConfigured: boolean,
): BinaryResolution | undefined {
  const newer = rejected.map(newerReleaseOf).find((binary) => binary !== undefined);
  if (newer !== undefined) {
    return untestedBinary(newer, isConfigured);
  }
  const outdated = rejected.map(outdatedReleaseOf).find((binary) => binary !== undefined);
  return outdated && { kind: "outdated-binary", ...outdated, isConfigured };
}

function untestedBinary(binary: UnsupportedBinary, isConfigured: boolean): ResolvedBinary {
  const { binaryPath, versionToken } = binary;
  return { kind: "resolved", binaryPath, untested: { versionToken, isConfigured } };
}
