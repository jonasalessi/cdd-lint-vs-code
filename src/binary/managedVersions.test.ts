import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createExecFileFake, validResponse, type ExecFileFake } from "./execFileFake";
import { managedBinaryPath } from "./managedBinaryPath";
import { managedVersionsOf } from "./managedVersionFolders";
import { managedBinaryCandidates, newestValidManagedBinary } from "./managedVersions";

describe("managedVersions", () => {
  let storageDir: string;
  let fake: ExecFileFake;

  function createFolders(...names: string[]): void {
    names.forEach((name) => mkdirSync(join(storageDir, "bin", name), { recursive: true }));
  }

  function pathOf(version: string): string {
    return managedBinaryPath({ storageDir, platform: "linux" }, version);
  }

  beforeEach(() => {
    storageDir = mkdtempSync(join(tmpdir(), "cdd-versions-"));
    fake = createExecFileFake();
  });

  afterEach(() => rmSync(storageDir, { recursive: true, force: true }));

  describe("managedVersionsOf", () => {
    it("lists the version folders of bin/, newest first", async () => {
      createFolders("v0.4.0", "v0.10.0", "v0.4.1", "staging-x", "v0.5.0-rc.1");
      writeFileSync(join(storageDir, "bin", "v9.9.9"), "a file, not a folder");

      const versions = await managedVersionsOf(storageDir);

      expect(versions.map((version) => version.tag)).toEqual(["v0.10.0", "v0.4.1", "v0.4.0"]);
    });

    it("is empty when bin/ does not exist", async () => {
      expect(await managedVersionsOf(storageDir)).toEqual([]);
    });
  });

  describe("managedBinaryCandidates", () => {
    it("gives the path of the pinned version when bin/ has no version folder", async () => {
      expect(await managedBinaryCandidates({ storageDir, platform: "linux" })).toEqual([
        pathOf("v0.5.0"),
      ]);
    });

    it("gives the path of each version folder, newest first", async () => {
      createFolders("v0.4.0", "v0.4.1");

      expect(await managedBinaryCandidates({ storageDir, platform: "linux" })).toEqual([
        pathOf("v0.4.1"),
        pathOf("v0.4.0"),
      ]);
    });
  });

  describe("newestValidManagedBinary", () => {
    it("skips a newer folder whose binary is not valid", async () => {
      createFolders("v0.4.0", "v0.4.1");
      fake.respond(pathOf("v0.4.0"), validResponse);

      const managed = await newestValidManagedBinary({
        storageDir,
        platform: "linux",
        execFile: fake.execFile,
      });

      expect(managed).toEqual({
        version: { tag: "v0.4.0", numbers: [0, 4, 0] },
        binaryPath: pathOf("v0.4.0"),
      });
    });

    it("is undefined when no folder holds a valid binary", async () => {
      createFolders("v0.4.0");

      const lookup = { storageDir, platform: "linux" as const, execFile: fake.execFile };
      expect(await newestValidManagedBinary(lookup)).toBeUndefined();
    });
  });
});
