import { rm } from "node:fs/promises";
import { managedVersionDir } from "@app/binary/managedBinaryPath";
import { managedVersionsOf } from "@app/binary/managedVersionFolders";
import { newestValidManagedBinary, type ManagedBinaryLookup } from "@app/binary/managedVersions";
import { compareReleases } from "@app/binary/releaseVersion";

// Runs when the extension starts. It deletes the version folders that are older than the newest
// valid managed binary. A newer folder stays, because another window can be about to use it.
export async function removeOldVersions(lookup: ManagedBinaryLookup): Promise<void> {
  const newest = await newestValidManagedBinary(lookup);
  if (newest === undefined) {
    return;
  }
  const versions = await managedVersionsOf(lookup.storageDir);
  const olderVersions = versions.filter(
    (version) => compareReleases(version.numbers, newest.version.numbers) < 0,
  );
  await Promise.all(olderVersions.map((version) => removeIgnoringErrors(lookup, version.tag)));
}

// A binary that runs in another window cannot be deleted on Windows. The next start tries again.
async function removeIgnoringErrors(lookup: ManagedBinaryLookup, version: string): Promise<void> {
  const versionDir = managedVersionDir(lookup.storageDir, version);
  await rm(versionDir, { recursive: true, force: true }).catch(() => undefined);
}
