import { managedBinaryPath, type ManagedBinaryLocation } from "./managedBinaryPath";
import { managedVersionsOf } from "./managedVersionFolders";
import type { ReleaseVersion } from "./releaseVersion";
import { validateBinary, type ExecFileFunction } from "./validateBinary";

export type ManagedBinaryLookup = ManagedBinaryLocation & { execFile: ExecFileFunction };

export type ManagedBinary = {
  version: ReleaseVersion;
  binaryPath: string;
};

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
