import { compareReleases, type ReleaseVersion } from "./releaseVersion";

// The releases whose output the extension reads correctly: v0.5.0 is the first release with
// version 2 of the editor contract. Move it with the contract tests.
const supportedRange = {
  minimum: [0, 5, 0],
  belowVersion: [0, 7, 0],
} as const satisfies Record<string, ReleaseVersion["numbers"]>;

export const supportedRangeText = `v${supportedRange.minimum.join(".")} or later and earlier than v${supportedRange.belowVersion.join(".")}`;

export function isInSupportedRange(numbers: ReleaseVersion["numbers"]): boolean {
  return (
    compareReleases(numbers, supportedRange.minimum) >= 0 &&
    compareReleases(numbers, supportedRange.belowVersion) < 0
  );
}
