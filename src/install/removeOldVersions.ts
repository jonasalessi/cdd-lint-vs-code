import { rm } from "node:fs/promises";
import { managedVersionDir } from "@app/binary/managedBinaryPath";
import { managedVersionsOf } from "@app/binary/managedVersionFolders";
import { newestValidManagedBinary, type ManagedBinaryLookup } from "@app/binary/managedVersions";
import { compareReleases } from "@app/binary/releaseVersion";
import { folderHoldsFile } from "./folderHoldsFile";

// configuredPath is the value of cdd.binaryPath, empty when it is not set.
export type OldVersionsCleanup = ManagedBinaryLookup & { configuredPath: string };

// Runs when the extension starts. It deletes the version folders that are older than the newest
// valid managed binary. A newer folder stays, because another window can be about to use it. The
// folder of the binary in cdd.binaryPath stays too, because the user selected that binary.
export async function removeOldVersions(cleanup: OldVersionsCleanup): Promise<void> {
  const newest = await newestValidManagedBinary(cleanup);
  if (newest === undefined) {
    return;
  }
  const versions = await managedVersionsOf(cleanup.storageDir);
  const olderVersions = versions.filter(
    (version) => compareReleases(version.numbers, newest.version.numbers) < 0,
  );
  await Promise.all(olderVersions.map((version) => removeUnlessConfigured(cleanup, version.tag)));
}

async function removeUnlessConfigured(cleanup: OldVersionsCleanup, version: string): Promise<void> {
  const versionDir = managedVersionDir(cleanup.storageDir, version);
  if (!(await folderHoldsFile(versionDir, cleanup.configuredPath))) {
    await removeIgnoringErrors(versionDir);
  }
}

// A binary that runs in another window cannot be deleted on Windows. The next start tries again.
async function removeIgnoringErrors(versionDir: string): Promise<void> {
  await rm(versionDir, { recursive: true, force: true }).catch(() => undefined);
}
