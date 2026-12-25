import type { BinaryValidation, UnsupportedBinary } from "./validateBinary";

// A release earlier than the supported range. The extension never uses it.
export function outdatedReleaseOf(validation: BinaryValidation): UnsupportedBinary | undefined {
  const isOutdated = !validation.isValid && validation.unsupported?.isNewer === false;
  return isOutdated ? unsupportedOf(validation) : undefined;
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
