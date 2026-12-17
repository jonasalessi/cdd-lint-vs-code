import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { compareReleases, parseStableTag, type ReleaseVersion } from "./releaseVersion";

// The version folders of <storageDir>/bin, newest first. Other entries of bin/ are not versions.
export async function managedVersionsOf(storageDir: string): Promise<ReleaseVersion[]> {
  const entries = await readdir(join(storageDir, "bin"), { withFileTypes: true }).catch(() => []);
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => parseStableTag(entry.name))
    .filter((version) => version !== undefined)
    .sort((first, second) => compareReleases(second.numbers, first.numbers));
}
