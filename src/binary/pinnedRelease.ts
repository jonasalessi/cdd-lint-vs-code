export type PinnedAsset = {
  name: string;
  sha256: string;
};

export const pinnedVersion = "v0.5.0";

export const pinnedReleaseUrl = releaseDownloadUrl(pinnedVersion);

export function releaseDownloadUrl(version: string): string {
  return `https://github.com/jonasalessi/cdd-lint/releases/download/${version}`;
}

// Keys are `${process.platform}-${process.arch}`. Keep the values equal to scripts/fetch-cdd.mjs.
export const pinnedAssets: Readonly<Record<string, PinnedAsset>> = {
  "darwin-x64": {
    name: "cdd_0.5.0_darwin_amd64.tar.gz",
    sha256: "76c3bcbf250b6873b7d8c4f5bbc05159cb49d7fb1dc20573d380aebdcfefa8a0",
  },
  "darwin-arm64": {
    name: "cdd_0.5.0_darwin_arm64.tar.gz",
    sha256: "d9bf2f59abe7180d422b25f738a5ffc829aff677c68f71edbf7965ae503cb551",
  },
  "linux-x64": {
    name: "cdd_0.5.0_linux_amd64.tar.gz",
    sha256: "33ce99fa24db5984adbd474a3c28f8a68f23b457c0dca8140a34b10c5b5db4b9",
  },
  "linux-arm64": {
    name: "cdd_0.5.0_linux_arm64.tar.gz",
    sha256: "79df0a500bc8f2919a7d718024635022f94633c2539200dec321f367d639a85a",
  },
  "win32-x64": {
    name: "cdd_0.5.0_windows_amd64.zip",
    sha256: "951840aefbb6f1fd920d42e3818c809cc2bcd79b37dfa326817b5b5002d6051e",
  },
};
