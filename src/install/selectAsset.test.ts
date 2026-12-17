import { describe, expect, it } from "vitest";
import { noAssetMessage, selectAsset } from "./selectAsset";

const releaseUrl = "https://github.com/jonasalessi/cdd-lint/releases/download/v0.5.0";

const rows = [
  {
    platform: "darwin",
    arch: "x64",
    name: "cdd_0.5.0_darwin_amd64.tar.gz",
    sha256: "76c3bcbf250b6873b7d8c4f5bbc05159cb49d7fb1dc20573d380aebdcfefa8a0",
  },
  {
    platform: "darwin",
    arch: "arm64",
    name: "cdd_0.5.0_darwin_arm64.tar.gz",
    sha256: "d9bf2f59abe7180d422b25f738a5ffc829aff677c68f71edbf7965ae503cb551",
  },
  {
    platform: "linux",
    arch: "x64",
    name: "cdd_0.5.0_linux_amd64.tar.gz",
    sha256: "33ce99fa24db5984adbd474a3c28f8a68f23b457c0dca8140a34b10c5b5db4b9",
  },
  {
    platform: "linux",
    arch: "arm64",
    name: "cdd_0.5.0_linux_arm64.tar.gz",
    sha256: "79df0a500bc8f2919a7d718024635022f94633c2539200dec321f367d639a85a",
  },
  {
    platform: "win32",
    arch: "x64",
    name: "cdd_0.5.0_windows_amd64.zip",
    sha256: "951840aefbb6f1fd920d42e3818c809cc2bcd79b37dfa326817b5b5002d6051e",
  },
] as const;

describe("selectAsset", () => {
  it.each(rows)("maps $platform/$arch to $name", ({ platform, arch, name, sha256 }) => {
    expect(selectAsset({ platform, arch })).toEqual({
      name,
      sha256,
      url: `${releaseUrl}/${name}`,
      version: "v0.5.0",
    });
  });

  it.each([
    { platform: "win32", arch: "arm64" },
    { platform: "linux", arch: "ia32" },
    { platform: "freebsd", arch: "x64" },
  ] as const)("maps $platform/$arch to no asset", (host) => {
    expect(selectAsset(host)).toBeUndefined();
  });

  it("reads the asset from the table that the caller supplies", () => {
    const assets = { "linux-x64": { name: "test.tar.gz", sha256: "abc" } };

    expect(selectAsset({ platform: "linux", arch: "x64" }, assets)).toEqual({
      name: "test.tar.gz",
      sha256: "abc",
      url: `${releaseUrl}/test.tar.gz`,
      version: "v0.5.0",
    });
  });
});

describe("noAssetMessage", () => {
  it("names the platform and the architecture", () => {
    expect(noAssetMessage({ platform: "win32", arch: "arm64" })).toBe(
      'No prebuilt CDD binary exists for win32-arm64. Install it with "go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest", then run "CDD: Select Binary".',
    );
  });
});
