import { compareReleases, parseStableTag, type ReleaseVersion } from "@app/binary/releaseVersion";

export type UpdateFacts = {
  latestTag: string;
  // The version token of the binary in use, from `cdd version`.
  currentToken: string;
  skippedTag: string | undefined;
};

// The releases whose output the extension reads correctly. Move it with the contract tests.
export const supportedRange = {
  minimum: [0, 2, 0],
  belowVersion: [0, 5, 0],
} as const satisfies Record<string, ReleaseVersion["numbers"]>;

// The release to offer, or undefined. A development build of cdd has no stable version.
export function decideUpdate(facts: UpdateFacts): ReleaseVersion | undefined {
  const latest = parseStableTag(facts.latestTag);
  const current = parseStableTag(facts.currentToken);
  if (latest === undefined || current === undefined || !isSupported(latest)) {
    return undefined;
  }
  return isLater(latest, current) && isLater(latest, skippedOf(facts)) ? latest : undefined;
}

function isSupported(version: ReleaseVersion): boolean {
  return (
    compareReleases(version.numbers, supportedRange.minimum) >= 0 &&
    compareReleases(version.numbers, supportedRange.belowVersion) < 0
  );
}

function skippedOf(facts: UpdateFacts): ReleaseVersion | undefined {
  return facts.skippedTag === undefined ? undefined : parseStableTag(facts.skippedTag);
}

function isLater(version: ReleaseVersion, other: ReleaseVersion | undefined): boolean {
  return other === undefined || compareReleases(version.numbers, other.numbers) > 0;
}
