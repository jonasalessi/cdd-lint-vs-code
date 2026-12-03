export type PinnedAsset = {
  name: string;
  sha256: string;
};

export const pinnedVersion = "v0.4.0";

export const pinnedReleaseUrl = releaseDownloadUrl(pinnedVersion);

export function releaseDownloadUrl(version: string): string {
  return `https://github.com/jonasalessi/cdd-lint/releases/download/${version}`;
}

// Keys are `${process.platform}-${process.arch}`. Keep the values equal to scripts/fetch-cdd.mjs.
export const pinnedAssets: Readonly<Record<string, PinnedAsset>> = {
  "darwin-x64": {
    name: "cdd_0.4.0_darwin_amd64.tar.gz",
    sha256: "87deb86562e1283d17306b283f396cfe5701347e9b6e1296cddd8b469c66ef48",
  },
  "darwin-arm64": {
    name: "cdd_0.4.0_darwin_arm64.tar.gz",
    sha256: "df2774a049ebe0ce79208253c1d16731c265e986a9a4b6a7e74829ff7d85f823",
  },
  "linux-x64": {
    name: "cdd_0.4.0_linux_amd64.tar.gz",
    sha256: "070e5c0b943a6198d3d900e0771066b7802b28d47b7cc179d0a407e69598b14c",
  },
  "linux-arm64": {
    name: "cdd_0.4.0_linux_arm64.tar.gz",
    sha256: "6a948574b0d8fb83a94839f4d964d85427b1ad7e6d85925e01bc126276bd3702",
  },
  "win32-x64": {
    name: "cdd_0.4.0_windows_amd64.zip",
    sha256: "70e4299bf2cac326c116522eab260c411f97a015892df1c891096aa8f0c1931a",
  },
};
