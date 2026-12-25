import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ExecFileFunction } from "@app/binary/validateBinary";
import { replaceInvalidBinary } from "./binaryReplacement";
import {
  everyBinaryIsValid,
  noBinaryIsValid,
  storageContentOf,
  writeStorageFile,
} from "./installTestSupport";

describe("replaceInvalidBinary, when the rename fails because the staged binary is missing", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "cdd-replacement-"));
    await writeStorageFile(tempDir, "cdd", "target");
  });

  afterEach(() => rm(tempDir, { recursive: true, force: true }));

  function replaceWithMissingBinary(execFile: ExecFileFunction): Promise<void> {
    const stagedPath = join(tempDir, "missing");
    return replaceInvalidBinary({ stagedPath, targetPath: join(tempDir, "cdd"), execFile });
  }

  it("keeps the target when it is valid by then", async () => {
    const answers = [noBinaryIsValid, everyBinaryIsValid];
    const validAtTheSecondCheck: ExecFileFunction = (file, args, options, callback) =>
      answers.shift()?.(file, args, options, callback);

    await replaceWithMissingBinary(validAtTheSecondCheck);

    expect(answers).toEqual([]);
    expect(await storageContentOf(tempDir)).toEqual({ cdd: "target" });
  });

  it("reports the error of the rename when the target is still not valid", async () => {
    await expect(replaceWithMissingBinary(noBinaryIsValid)).rejects.toMatchObject({
      code: "ENOENT",
      syscall: "rename",
    });
  });
});
