import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { managedBinaryPath, type ManagedBinaryLocation } from "./managedBinaryPath";
import { compareReleases, parseStableTag, type ReleaseVersion } from "./releaseVersion";
import { validateBinary, type ExecFileFunction } from "./validateBinary";

export type ManagedBinaryLookup = ManagedBinaryLocation & { execFile: ExecFileFunction };

export type ManagedBinary = {
  version: ReleaseVersion;
  binaryPath: string;
};

// The version folders of <storageDir>/bin, newest first. Other entries of bin/ are not versions.
export async function managedVersionsOf(storageDir: string): Promise<ReleaseVersion[]> {
  const entries = await readdir(join(storageDir, "bin"), { withFileTypes: true }).catch(() => []);
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => parseStableTag(entry.name))
    .filter((version) => version !== undefined)
    .sort((first, second) => compareReleases(second.numbers, first.numbers));
}

// The managed binaries to try, newest first. With no version folder, the path of the pinned version.
export async function managedBinaryCandidates(location: ManagedBinaryLocation): Promise<string[]> {
  const versions = await managedVersionsOf(location.storageDir);
  return versions.length === 0
    ? [managedBinaryPath(location)]
    : versions.map((version) => managedBinaryPath(location, version.tag));
}

export async function newestValidManagedBinary(
  lookup: ManagedBinaryLookup,
): Promise<ManagedBinary | undefined> {
  for (const version of await managedVersionsOf(lookup.storageDir)) {
    const binaryPath = managedBinaryPath(lookup, version.tag);
    if ((await validateBinary(binaryPath, lookup.execFile)).isValid) {
      return { version, binaryPath };
    }
  }
  return undefined;
}
