import { describe, expect, it } from "vitest";
import { noAssetMessage, selectAsset } from "./selectAsset";

const releaseUrl = "https://github.com/jonasalessi/cdd-lint/releases/download/v0.6.0";

const rows = [
  {
    platform: "darwin",
    arch: "x64",
    name: "cdd_0.6.0_darwin_amd64.tar.gz",
    sha256: "c32af2337d28034cf126ac5ae65c47976e9d6fe0dd320a3b3a803078ce8184da",
  },
  {
    platform: "darwin",
    arch: "arm64",
    name: "cdd_0.6.0_darwin_arm64.tar.gz",
    sha256: "716dd9ffddbbeda55ef01f3307604380292800aafdfd62e9174ac988d124da4a",
  },
  {
    platform: "linux",
    arch: "x64",
    name: "cdd_0.6.0_linux_amd64.tar.gz",
    sha256: "9d0fffbf6fb70c84c9c671d5e1bff3a3ae72a4668e41158461a812d3f7eec0b8",
  },
  {
    platform: "linux",
    arch: "arm64",
    name: "cdd_0.6.0_linux_arm64.tar.gz",
    sha256: "e877f400ea5d56bae487b61dda058997901fc73472f35d7b13dcb02688a19007",
  },
  {
    platform: "win32",
    arch: "x64",
    name: "cdd_0.6.0_windows_amd64.zip",
    sha256: "46100df2b1a26e25688cd9c22c91004db2636dad09ef61e7fe35d1f962c1aba9",
  },
] as const;

describe("selectAsset", () => {
  it.each(rows)("maps $platform/$arch to $name", ({ platform, arch, name, sha256 }) => {
    expect(selectAsset({ platform, arch })).toEqual({
      name,
      sha256,
      url: `${releaseUrl}/${name}`,
      version: "v0.6.0",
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
      version: "v0.6.0",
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
