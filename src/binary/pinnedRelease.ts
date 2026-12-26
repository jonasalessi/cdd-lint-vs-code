export type PinnedAsset = {
  name: string;
  sha256: string;
};

export const pinnedVersion = "v0.8.0";

export const pinnedReleaseUrl = releaseDownloadUrl(pinnedVersion);

export function releaseDownloadUrl(version: string): string {
  return `https://github.com/jonasalessi/cdd-lint/releases/download/${version}`;
}

// Keys are `${process.platform}-${process.arch}`. Keep the values equal to scripts/fetch-cdd.mjs.
export const pinnedAssets: Readonly<Record<string, PinnedAsset>> = {
  "darwin-x64": {
    name: "cdd_0.8.0_darwin_amd64.tar.gz",
    sha256: "5d472fc14a79022a95a0a2de8f2032b22b62427379394951a9a6422262dd38e2",
  },
  "darwin-arm64": {
    name: "cdd_0.8.0_darwin_arm64.tar.gz",
    sha256: "8124745c0c2a90e3721babf927f8e8e640d33b9e890a917527daf5effe17743f",
  },
  "linux-x64": {
    name: "cdd_0.8.0_linux_amd64.tar.gz",
    sha256: "ef242fb4d7584dfd0039bbede82d10d037b286d2db07b1e2ae42b93456eb35f2",
  },
  "linux-arm64": {
    name: "cdd_0.8.0_linux_arm64.tar.gz",
    sha256: "bd1403184420000a2736cdf0abaa794ecaa1a047df267d038841c42f1169b71d",
  },
  "win32-x64": {
    name: "cdd_0.8.0_windows_amd64.zip",
    sha256: "2fe1addeb64dfba94979ea9c5cbdc12063f8970108b41cb9d370af0481fd46f7",
  },
};
