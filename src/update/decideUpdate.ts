import { compareReleases, parseStableTag, type ReleaseVersion } from "@app/binary/releaseVersion";
import { isInSupportedRange } from "@app/binary/supportedRange";

export type UpdateFacts = {
  latestTag: string;
  // The version token of the binary in use, from `cdd version`.
  currentToken: string;
  skippedTag: string | undefined;
};

// The release to offer, or undefined. A development build of cdd has no stable version.
export function decideUpdate(facts: UpdateFacts): ReleaseVersion | undefined {
  const latest = parseStableTag(facts.latestTag);
  const current = parseStableTag(facts.currentToken);
  if (latest === undefined || current === undefined || !isInSupportedRange(latest.numbers)) {
    return undefined;
  }
  return isLater(latest, current) && isLater(latest, skippedOf(facts)) ? latest : undefined;
}

function skippedOf(facts: UpdateFacts): ReleaseVersion | undefined {
  return facts.skippedTag === undefined ? undefined : parseStableTag(facts.skippedTag);
}

function isLater(version: ReleaseVersion, other: ReleaseVersion | undefined): boolean {
  return other === undefined || compareReleases(version.numbers, other.numbers) > 0;
}
