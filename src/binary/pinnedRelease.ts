export type PinnedAsset = {
  name: string;
  sha256: string;
};

export const pinnedVersion = "v0.7.1";

export const pinnedReleaseUrl = releaseDownloadUrl(pinnedVersion);

export function releaseDownloadUrl(version: string): string {
  return `https://github.com/jonasalessi/cdd-lint/releases/download/${version}`;
}

// Keys are `${process.platform}-${process.arch}`. Keep the values equal to scripts/fetch-cdd.mjs.
export const pinnedAssets: Readonly<Record<string, PinnedAsset>> = {
  "darwin-x64": {
    name: "cdd_0.7.1_darwin_amd64.tar.gz",
    sha256: "1d2529fad8e639641dba92c3ccbc6d9d849cdb2fffe81b14c5d382e733590d3b",
  },
  "darwin-arm64": {
    name: "cdd_0.7.1_darwin_arm64.tar.gz",
    sha256: "4dbcd4d9cbdb84b0d385c2b5fc4cdd7bd355dc549092d6f5ce2746514f06831e",
  },
  "linux-x64": {
    name: "cdd_0.7.1_linux_amd64.tar.gz",
    sha256: "4c51edebb220823966a1dc09a33ecb8a0b4c5c155e4b3dd307172d99bf7e6aac",
  },
  "linux-arm64": {
    name: "cdd_0.7.1_linux_arm64.tar.gz",
    sha256: "0ca51c8c6956f67e796a28156ec6872fee01f4fd4d7ee2467dfaee2ea81bba56",
  },
  "win32-x64": {
    name: "cdd_0.7.1_windows_amd64.zip",
    sha256: "7c3af699d218003e35076071264d77045300e11bbbaa4eec3c27a70b90126892",
  },
};
