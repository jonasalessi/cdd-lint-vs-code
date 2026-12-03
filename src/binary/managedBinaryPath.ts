import { join } from "node:path";
import { pinnedVersion } from "./pinnedRelease";

export type ManagedBinaryLocation = {
  storageDir: string;
  platform: NodeJS.Platform;
};

export function binaryFileName(platform: NodeJS.Platform): string {
  return platform === "win32" ? "cdd.exe" : "cdd";
}

export function managedVersionDir(storageDir: string, version: string): string {
  return join(storageDir, "bin", version);
}

export function managedBinaryPath(
  location: ManagedBinaryLocation,
  version: string = pinnedVersion,
): string {
  return join(managedVersionDir(location.storageDir, version), binaryFileName(location.platform));
}
