import { mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { existingBinaryIsValid, storageContentOf, writeStorageFile } from "./installTestSupport";
import { removeOldVersions } from "./removeOldVersions";

describe("removeOldVersions", () => {
  let storageDir: string;

  beforeEach(async () => {
    storageDir = await mkdtemp(join(tmpdir(), "cdd-cleanup-"));
  });

  afterEach(() => rm(storageDir, { recursive: true, force: true }));

  function removeAtStart(configuredPath = ""): Promise<void> {
    return removeOldVersions({
      storageDir,
      platform: "linux",
      execFile: existingBinaryIsValid,
      configuredPath,
    });
  }

  it("requirement 9: deletes the folders older than the newest valid binary at the next start", async () => {
    await writeStorageFile(storageDir, "bin/v0.1.0/cdd", "old");
    await writeStorageFile(storageDir, "bin/v0.4.0/cdd", "pinned");
    await writeStorageFile(storageDir, "bin/v0.4.1/cdd", "update");
    await writeStorageFile(storageDir, "bin/notes.txt", "not a version");
    await writeStorageFile(storageDir, "staging-1/v0.4.2/cdd", "another window");

    await removeAtStart();

    expect(await storageContentOf(storageDir)).toEqual({
      "bin/": "",
      "bin/notes.txt": "not a version",
      "bin/v0.4.1/": "",
      "bin/v0.4.1/cdd": "update",
      "staging-1/": "",
      "staging-1/v0.4.2/": "",
      "staging-1/v0.4.2/cdd": "another window",
    });
  });

  describe("requirement 10: with an old version in cdd.binaryPath", () => {
    let configuredPath: string;

    beforeEach(async () => {
      configuredPath = join(storageDir, "bin", "v0.5.0", "cdd");
      await writeStorageFile(storageDir, "bin/v0.4.1/cdd", "old");
      await writeStorageFile(storageDir, "bin/v0.5.0/cdd", "configured");
      await writeStorageFile(storageDir, "bin/v0.6.0/cdd", "newest");
    });

    async function expectConfiguredVersionIsKept(): Promise<void> {
      expect(await storageContentOf(join(storageDir, "bin"))).toEqual({
        "v0.5.0/": "",
        "v0.5.0/cdd": "configured",
        "v0.6.0/": "",
        "v0.6.0/cdd": "newest",
      });
    }

    it("keeps its folder and deletes the other old folders", async () => {
      await removeAtStart(configuredPath);

      await expectConfiguredVersionIsKept();
    });

    it.skipIf(process.platform === "win32")("keeps its folder behind a link", async () => {
      const linkPath = join(storageDir, "cdd-link");
      await symlink(configuredPath, linkPath);

      await removeAtStart(linkPath);

      await expectConfiguredVersionIsKept();
    });
  });

  it("keeps a newer folder whose binary is not valid", async () => {
    await writeStorageFile(storageDir, "bin/v0.4.0/cdd", "pinned");
    await writeStorageFile(storageDir, "bin/v0.4.1/other", "no binary");

    await removeAtStart();

    expect(Object.keys(await storageContentOf(storageDir))).toEqual(
      expect.arrayContaining(["bin/v0.4.0/cdd", "bin/v0.4.1/other"]),
    );
  });

  it("deletes nothing when no folder holds a valid binary", async () => {
    await writeStorageFile(storageDir, "bin/v0.1.0/other", "no binary");
    const before = await storageContentOf(storageDir);

    await removeAtStart();

    expect(await storageContentOf(storageDir)).toEqual(before);
  });
});
