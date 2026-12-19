export type PinnedAsset = {
  name: string;
  sha256: string;
};

export const pinnedVersion = "v0.6.0";

export const pinnedReleaseUrl = releaseDownloadUrl(pinnedVersion);

export function releaseDownloadUrl(version: string): string {
  return `https://github.com/jonasalessi/cdd-lint/releases/download/${version}`;
}

// Keys are `${process.platform}-${process.arch}`. Keep the values equal to scripts/fetch-cdd.mjs.
export const pinnedAssets: Readonly<Record<string, PinnedAsset>> = {
  "darwin-x64": {
    name: "cdd_0.6.0_darwin_amd64.tar.gz",
    sha256: "c32af2337d28034cf126ac5ae65c47976e9d6fe0dd320a3b3a803078ce8184da",
  },
  "darwin-arm64": {
    name: "cdd_0.6.0_darwin_arm64.tar.gz",
    sha256: "716dd9ffddbbeda55ef01f3307604380292800aafdfd62e9174ac988d124da4a",
  },
  "linux-x64": {
    name: "cdd_0.6.0_linux_amd64.tar.gz",
    sha256: "9d0fffbf6fb70c84c9c671d5e1bff3a3ae72a4668e41158461a812d3f7eec0b8",
  },
  "linux-arm64": {
    name: "cdd_0.6.0_linux_arm64.tar.gz",
    sha256: "e877f400ea5d56bae487b61dda058997901fc73472f35d7b13dcb02688a19007",
  },
  "win32-x64": {
    name: "cdd_0.6.0_windows_amd64.zip",
    sha256: "46100df2b1a26e25688cd9c22c91004db2636dad09ef61e7fe35d1f962c1aba9",
  },
};
