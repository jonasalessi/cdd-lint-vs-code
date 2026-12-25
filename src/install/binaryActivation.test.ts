import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { activateVersionDir } from "./binaryActivation";
import { createHttpsGetFake } from "./httpsGetFake";
import { noBinaryIsValid } from "./installTestSupport";

describe("activateVersionDir", () => {
  let storageDir: string;

  beforeEach(async () => {
    storageDir = await mkdtemp(join(tmpdir(), "cdd-activation-"));
  });

  afterEach(() => rm(storageDir, { recursive: true, force: true }));

  // A missing staged folder makes the rename fail on each platform, and also for the root user.
  it("reports the error of the folder rename when there is no version folder", async () => {
    const stagedVersionDir = join(storageDir, "staging-1", "v0.6.0");

    const activation = activateVersionDir(stagedVersionDir, {
      storageDir,
      version: "v0.6.0",
      platform: "linux",
      httpsGet: createHttpsGetFake({}).httpsGet,
      execFile: noBinaryIsValid,
    });

    await expect(activation).rejects.toMatchObject({
      syscall: "rename",
      path: stagedVersionDir,
      dest: join(storageDir, "bin", "v0.6.0"),
    });
  });
});
