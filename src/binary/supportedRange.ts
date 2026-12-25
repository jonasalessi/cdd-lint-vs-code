import { compareReleases, type ReleaseVersion } from "./releaseVersion";

// The releases that the contract tests ran with: v0.7.0 is the first release that writes a failed
// run as an error document. An earlier release is never used. A newer one is used when no other is
// found.
const supportedRange = {
  minimum: [0, 7, 0],
  belowVersion: [0, 8, 0],
} as const satisfies Record<string, ReleaseVersion["numbers"]>;

export const minimumVersionText = `v${supportedRange.minimum.join(".")}`;

export const supportedRangeText = `${minimumVersionText} or later and earlier than v${supportedRange.belowVersion.join(".")}`;

export function isInSupportedRange(numbers: ReleaseVersion["numbers"]): boolean {
  return (
    compareReleases(numbers, supportedRange.minimum) >= 0 && !isNewerThanSupportedRange(numbers)
  );
}

export function isNewerThanSupportedRange(numbers: ReleaseVersion["numbers"]): boolean {
  return compareReleases(numbers, supportedRange.belowVersion) >= 0;
}
