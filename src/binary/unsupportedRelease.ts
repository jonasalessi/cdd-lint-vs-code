import type { BinaryValidation, UnsupportedBinary } from "./validateBinary";

// The first binary with a version outside the supported range is the one that the user expects.
export function firstUnsupportedOf(
  rejected: readonly BinaryValidation[],
): UnsupportedBinary | undefined {
  return rejected.map(unsupportedOf).find((binary) => binary !== undefined);
}

// A release newer than the supported range. Its report can be different, so the extension uses it
// only when no location has a supported binary, or when the user chose it.
export function newerReleaseOf(validation: BinaryValidation): UnsupportedBinary | undefined {
  const isNewer = !validation.isValid && validation.unsupported?.isNewer === true;
  return isNewer ? unsupportedOf(validation) : undefined;
}

function unsupportedOf(validation: BinaryValidation): UnsupportedBinary | undefined {
  if (validation.isValid || validation.unsupported === undefined) {
    return undefined;
  }
  const { binaryPath, versionToken } = validation.unsupported;
  return { binaryPath, versionToken };
}
