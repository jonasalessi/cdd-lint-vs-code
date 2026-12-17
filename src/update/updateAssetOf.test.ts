import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createHttpsGetFake, type FakeRoute } from "@app/install/httpsGetFake";
import { checksumsUrlOf, updateAssetOf } from "./updateAssetOf";

const releaseUrl = "https://github.com/jonasalessi/cdd-lint/releases/download/v0.4.1";
const armSha256 = "a".repeat(64);
const checksumsFile = [
  `${"b".repeat(64)}  cdd_0.4.1_linux_amd64.tar.gz`,
  `${armSha256}  cdd_0.4.1_linux_arm64.tar.gz`,
].join("\n");

describe("updateAssetOf", () => {
  let storageDir: string;

  beforeEach(async () => {
    storageDir = await mkdtemp(join(tmpdir(), "cdd-update-asset-"));
  });

  afterEach(() => rm(storageDir, { recursive: true, force: true }));

  function assetFor(host: { platform: NodeJS.Platform; arch: string }, route: FakeRoute) {
    const { httpsGet } = createHttpsGetFake({ [checksumsUrlOf("v0.4.1")]: route });
    return updateAssetOf({ tag: "v0.4.1", host }, { storageDir, httpsGet });
  }

  it("names the checksums file without the v from v0.3.0", () => {
    expect(checksumsUrlOf("v0.4.1")).toBe(`${releaseUrl}/cdd_0.4.1_checksums.txt`);
  });

  it("requirement 8: selects the archive of the platform and architecture of the host", async () => {
    const route = { status: 200, body: Buffer.from(checksumsFile) };

    expect(await assetFor({ platform: "linux", arch: "arm64" }, route)).toEqual({
      name: "cdd_0.4.1_linux_arm64.tar.gz",
      sha256: armSha256,
      url: `${releaseUrl}/cdd_0.4.1_linux_arm64.tar.gz`,
      version: "v0.4.1",
    });
    expect(await readdir(storageDir)).toEqual([]);
  });

  it("fails when the checksums file has no line for the archive", async () => {
    const route = { status: 200, body: Buffer.from(checksumsFile) };

    await expect(assetFor({ platform: "darwin", arch: "arm64" }, route)).rejects.toThrow(
      "has no line for cdd_0.4.1_darwin_arm64.tar.gz",
    );
  });

  it("fails when the host has no archive", async () => {
    const route = { status: 200, body: Buffer.from(checksumsFile) };

    await expect(assetFor({ platform: "win32", arch: "arm64" }, route)).rejects.toThrow(
      "has no archive for this platform",
    );
  });

  it("fails when the download of the checksums file fails", async () => {
    await expect(assetFor({ platform: "linux", arch: "arm64" }, { status: 404 })).rejects.toThrow(
      "HTTP status 404",
    );
    expect(await readdir(storageDir)).toEqual([]);
  });
});
