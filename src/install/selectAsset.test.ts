import { describe, expect, it } from "vitest";
import { noAssetProblem, selectAsset } from "./selectAsset";

const releaseUrl = "https://github.com/jonasalessi/cdd-lint/releases/download/v0.8.0";

const rows = [
  {
    platform: "darwin",
    arch: "x64",
    name: "cdd_0.8.0_darwin_amd64.tar.gz",
    sha256: "5d472fc14a79022a95a0a2de8f2032b22b62427379394951a9a6422262dd38e2",
  },
  {
    platform: "darwin",
    arch: "arm64",
    name: "cdd_0.8.0_darwin_arm64.tar.gz",
    sha256: "8124745c0c2a90e3721babf927f8e8e640d33b9e890a917527daf5effe17743f",
  },
  {
    platform: "linux",
    arch: "x64",
    name: "cdd_0.8.0_linux_amd64.tar.gz",
    sha256: "ef242fb4d7584dfd0039bbede82d10d037b286d2db07b1e2ae42b93456eb35f2",
  },
  {
    platform: "linux",
    arch: "arm64",
    name: "cdd_0.8.0_linux_arm64.tar.gz",
    sha256: "bd1403184420000a2736cdf0abaa794ecaa1a047df267d038841c42f1169b71d",
  },
  {
    platform: "win32",
    arch: "x64",
    name: "cdd_0.8.0_windows_amd64.zip",
    sha256: "2fe1addeb64dfba94979ea9c5cbdc12063f8970108b41cb9d370af0481fd46f7",
  },
] as const;

describe("selectAsset", () => {
  it.each(rows)("maps $platform/$arch to $name", ({ platform, arch, name, sha256 }) => {
    expect(selectAsset({ platform, arch })).toEqual({
      name,
      sha256,
      url: `${releaseUrl}/${name}`,
      version: "v0.8.0",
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
      version: "v0.8.0",
    });
  });
});

describe("noAssetProblem", () => {
  it("names the platform and the architecture", () => {
    expect(noAssetProblem({ platform: "win32", arch: "arm64" })).toMatchObject({
      code: "X2005",
      message: "No prebuilt CDD binary exists for win32-arm64.",
    });
  });
});
