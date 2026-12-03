import { describe, expect, it } from "vitest";
import { noAssetMessage, selectAsset } from "./selectAsset";

const releaseUrl = "https://github.com/jonasalessi/cdd-lint/releases/download/v0.4.0";

const rows = [
  {
    platform: "darwin",
    arch: "x64",
    name: "cdd_0.4.0_darwin_amd64.tar.gz",
    sha256: "87deb86562e1283d17306b283f396cfe5701347e9b6e1296cddd8b469c66ef48",
  },
  {
    platform: "darwin",
    arch: "arm64",
    name: "cdd_0.4.0_darwin_arm64.tar.gz",
    sha256: "df2774a049ebe0ce79208253c1d16731c265e986a9a4b6a7e74829ff7d85f823",
  },
  {
    platform: "linux",
    arch: "x64",
    name: "cdd_0.4.0_linux_amd64.tar.gz",
    sha256: "070e5c0b943a6198d3d900e0771066b7802b28d47b7cc179d0a407e69598b14c",
  },
  {
    platform: "linux",
    arch: "arm64",
    name: "cdd_0.4.0_linux_arm64.tar.gz",
    sha256: "6a948574b0d8fb83a94839f4d964d85427b1ad7e6d85925e01bc126276bd3702",
  },
  {
    platform: "win32",
    arch: "x64",
    name: "cdd_0.4.0_windows_amd64.zip",
    sha256: "70e4299bf2cac326c116522eab260c411f97a015892df1c891096aa8f0c1931a",
  },
] as const;

describe("selectAsset", () => {
  it.each(rows)("maps $platform/$arch to $name", ({ platform, arch, name, sha256 }) => {
    expect(selectAsset({ platform, arch })).toEqual({
      name,
      sha256,
      url: `${releaseUrl}/${name}`,
      version: "v0.4.0",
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
      version: "v0.4.0",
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
