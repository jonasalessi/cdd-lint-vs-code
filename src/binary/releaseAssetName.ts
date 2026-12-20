export type ReleaseHost = {
  platform: NodeJS.Platform;
  arch: string;
};

// Keys are `${process.platform}-${process.arch}`. Values are the os_arch part of the asset name:
// win32 is "windows" and x64 is "amd64". cdd-lint publishes no other pair.
const publishedTargets: Readonly<Record<string, string>> = {
  "darwin-x64": "darwin_amd64",
  "darwin-arm64": "darwin_arm64",
  "linux-x64": "linux_amd64",
  "linux-arm64": "linux_arm64",
  "win32-x64": "windows_amd64",
};

// From v0.3.0, cdd-lint drops the "v" from the version in its asset names.
const firstMinorWithoutPrefix = 3;

// The name of the archive that a cdd-lint release publishes for a host, for example
// cdd_<version>_linux_amd64.tar.gz. Undefined when the release has no archive for the host.
export function releaseAssetName(version: string, host: ReleaseHost): string | undefined {
  const target = publishedTargets[`${host.platform}-${host.arch}`];
  if (target === undefined) {
    return undefined;
  }
  const extension = host.platform === "win32" ? "zip" : "tar.gz";
  return `cdd_${versionInAssetName(version)}_${target}.${extension}`;
}

export function versionInAssetName(version: string): string {
  const bareVersion = version.replace(/^v/, "");
  return hasPrefixInAssetName(bareVersion) ? `v${bareVersion}` : bareVersion;
}

function hasPrefixInAssetName(bareVersion: string): boolean {
  const [major, minor] = bareVersion.split(".").map(Number);
  return major === 0 && (minor ?? 0) < firstMinorWithoutPrefix;
}
