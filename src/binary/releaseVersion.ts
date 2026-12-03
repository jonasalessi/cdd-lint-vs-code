export type ReleaseVersion = {
  tag: string;
  numbers: readonly [number, number, number];
};

// SemVer 2.0 (semver.org) with a leading "v". Group 4 is the pre-release part.
const strictTagPattern =
  /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*)?(?:\+[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*)?$/;

// Undefined for a tag that is not strict SemVer 2.0, and for a pre-release.
export function parseStableTag(tag: string): ReleaseVersion | undefined {
  const match = strictTagPattern.exec(tag);
  if (match === null || match[4] !== undefined) {
    return undefined;
  }
  return { tag, numbers: [Number(match[1]), Number(match[2]), Number(match[3])] };
}

// Negative when `first` is earlier than `second`, 0 when equal, positive when later.
export function compareReleases(
  first: ReleaseVersion["numbers"],
  second: ReleaseVersion["numbers"],
): number {
  const difference = first.map((number, index) => number - (second[index] ?? 0));
  return difference.find((value) => value !== 0) ?? 0;
}
