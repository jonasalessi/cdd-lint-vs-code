import { describe, expect, it } from "vitest";
import { noAssetMessage, selectAsset } from "./selectAsset";

const releaseUrl = "https://github.com/jonasalessi/cdd-lint/releases/download/v0.7.1";

const rows = [
  {
    platform: "darwin",
    arch: "x64",
    name: "cdd_0.7.1_darwin_amd64.tar.gz",
    sha256: "1d2529fad8e639641dba92c3ccbc6d9d849cdb2fffe81b14c5d382e733590d3b",
  },
  {
    platform: "darwin",
    arch: "arm64",
    name: "cdd_0.7.1_darwin_arm64.tar.gz",
    sha256: "4dbcd4d9cbdb84b0d385c2b5fc4cdd7bd355dc549092d6f5ce2746514f06831e",
  },
  {
    platform: "linux",
    arch: "x64",
    name: "cdd_0.7.1_linux_amd64.tar.gz",
    sha256: "4c51edebb220823966a1dc09a33ecb8a0b4c5c155e4b3dd307172d99bf7e6aac",
  },
  {
    platform: "linux",
    arch: "arm64",
    name: "cdd_0.7.1_linux_arm64.tar.gz",
    sha256: "0ca51c8c6956f67e796a28156ec6872fee01f4fd4d7ee2467dfaee2ea81bba56",
  },
  {
    platform: "win32",
    arch: "x64",
    name: "cdd_0.7.1_windows_amd64.zip",
    sha256: "7c3af699d218003e35076071264d77045300e11bbbaa4eec3c27a70b90126892",
  },
] as const;

describe("selectAsset", () => {
  it.each(rows)("maps $platform/$arch to $name", ({ platform, arch, name, sha256 }) => {
    expect(selectAsset({ platform, arch })).toEqual({
      name,
      sha256,
      url: `${releaseUrl}/${name}`,
      version: "v0.7.1",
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
      version: "v0.7.1",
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
