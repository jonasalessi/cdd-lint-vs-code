import { describe, expect, it } from "vitest";
import { releaseAssetName, versionInAssetName } from "./releaseAssetName";

describe("releaseAssetName", () => {
  it.each([
    ["darwin", "x64", "cdd_0.4.0_darwin_amd64.tar.gz"],
    ["darwin", "arm64", "cdd_0.4.0_darwin_arm64.tar.gz"],
    ["linux", "x64", "cdd_0.4.0_linux_amd64.tar.gz"],
    ["linux", "arm64", "cdd_0.4.0_linux_arm64.tar.gz"],
    ["win32", "x64", "cdd_0.4.0_windows_amd64.zip"],
  ] as const)("names the v0.4.0 archive of %s/%s %s", (platform, arch, name) => {
    expect(releaseAssetName("v0.4.0", { platform, arch })).toBe(name);
  });

  it.each([
    ["v0.1.0", "cdd_v0.1.0_linux_amd64.tar.gz"],
    ["v0.2.0", "cdd_v0.2.0_linux_amd64.tar.gz"],
    ["v0.3.0", "cdd_0.3.0_linux_amd64.tar.gz"],
    ["v1.0.0", "cdd_1.0.0_linux_amd64.tar.gz"],
  ])("keeps the v in the name up to v0.2.x only: %s", (version, name) => {
    expect(releaseAssetName(version, { platform: "linux", arch: "x64" })).toBe(name);
  });

  it.each([
    { platform: "win32", arch: "arm64" },
    { platform: "linux", arch: "ia32" },
    { platform: "freebsd", arch: "x64" },
  ] as const)("has no name for $platform/$arch", (host) => {
    expect(releaseAssetName("v0.4.0", host)).toBeUndefined();
  });
});

describe("versionInAssetName", () => {
  it.each([
    ["v0.2.9", "v0.2.9"],
    ["v0.3.0", "0.3.0"],
    ["0.4.1", "0.4.1"],
  ])("writes %s as %s", (version, written) => {
    expect(versionInAssetName(version)).toBe(written);
  });
});
