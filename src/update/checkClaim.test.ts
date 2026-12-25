import { mkdir, mkdtemp, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { storageContentOf, writeStorageFile } from "@app/install/installTestSupport";
import { checkClaimsIn } from "./checkClaim";

describe("checkClaimsIn", () => {
  let tempDir: string;
  let storageDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "cdd-claim-"));
    storageDir = join(tempDir, "globalStorage");
  });

  afterEach(() => rm(tempDir, { recursive: true, force: true }));

  it("gives a claim to one of several windows that ask at the same time", async () => {
    const windows = Array.from({ length: 8 }, () => checkClaimsIn(storageDir));

    const results = await Promise.all(windows.map((claims) => claims.claim("day-1")));

    expect(results.filter((isWon) => isWon)).toHaveLength(1);
  });

  it("gives a released claim again", async () => {
    const claims = checkClaimsIn(storageDir);
    await claims.claim("day-1");
    await claims.release("day-1");

    expect(await claims.claim("day-1")).toBe(true);
  });

  it("deletes the older claims", async () => {
    const claims = checkClaimsIn(storageDir);
    await claims.claim("day-1");

    expect(await claims.claim("day-2")).toBe(true);
    expect(await readdir(join(storageDir, "update-check"))).toEqual(["day-2"]);
  });

  it("keeps a file and a folder with content that are not claims", async () => {
    const claimsDir = join(storageDir, "update-check");
    await writeStorageFile(claimsDir, "file", "not a claim");
    await writeStorageFile(claimsDir, "folder/file", "not a claim");
    await mkdir(join(claimsDir, "day-1"));

    expect(await checkClaimsIn(storageDir).claim("day-2")).toBe(true);
    expect(await storageContentOf(claimsDir)).toEqual({
      "day-2/": "",
      file: "not a claim",
      "folder/": "",
      "folder/file": "not a claim",
    });
  });

  it.skipIf(process.platform === "win32")(
    "lets the check run and changes nothing when update-check is a link to a folder",
    async () => {
      const linkedDir = join(tempDir, "linked");
      await writeStorageFile(linkedDir, "file", "a file of the user");
      await writeStorageFile(linkedDir, "folder/file", "another file of the user");
      await mkdir(join(linkedDir, "day-1"));
      const linkedContent = await storageContentOf(linkedDir);
      await mkdir(storageDir);
      await symlink(linkedDir, join(storageDir, "update-check"));
      const claims = checkClaimsIn(storageDir);

      expect(await claims.claim("day-1")).toBe(true);
      expect(await claims.claim("day-2")).toBe(true);
      await claims.release("day-1");

      expect(await storageContentOf(linkedDir)).toEqual(linkedContent);
    },
  );

  it("lets the check run when the claim cannot be stored", async () => {
    await writeFile(storageDir, "a file at the path of the storage folder");
    const claims = checkClaimsIn(storageDir);

    expect(await claims.claim("day-1")).toBe(true);
    await expect(claims.release("day-1")).resolves.toBeUndefined();
  });
});
