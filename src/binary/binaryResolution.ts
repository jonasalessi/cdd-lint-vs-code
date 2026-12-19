import type { BinaryFailureClass } from "./binaryFailureClass";
import type { BinaryValidation, UnsupportedBinary } from "./validateBinary";

export type BinaryResolution =
  | { kind: "resolved"; binaryPath: string }
  | { kind: "invalid-binary"; failureClass: BinaryFailureClass }
  | ({ kind: "unsupported-binary" } & UnsupportedBinary)
  | { kind: "no-binary" };

// The result of a discovery in which no candidate is valid. The first candidate with an
// unsupported version is the one that the user expects the extension to use.
export function failedDiscoveryOf(rejected: readonly BinaryValidation[]): BinaryResolution {
  const unsupported = rejected.map(unsupportedOf).find((binary) => binary !== undefined);
  return unsupported === undefined
    ? { kind: "no-binary" }
    : { kind: "unsupported-binary", ...unsupported };
}

function unsupportedOf(validation: BinaryValidation): UnsupportedBinary | undefined {
  return validation.isValid ? undefined : validation.unsupported;
}
