import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ConfigLimitError } from "./ConfigLimitError";
import { maxConfigBytes, readConfigFile } from "./readConfigFile";

describe("readConfigFile", () => {
  let directory: string;
  let configPath: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "cdd-read-config-"));
    configPath = join(directory, "cdd.config.yaml");
  });

  afterEach(() => rmSync(directory, { recursive: true, force: true }));

  it.each([
    ["an empty file", 0],
    ["a file just below the limit", maxConfigBytes - 1],
    ["a file at the limit", maxConfigBytes],
  ])("gives all bytes of %s", async (_case, size) => {
    const bytes = Buffer.alloc(size, "a\n");
    writeFileSync(configPath, bytes);

    expect((await readConfigFile(configPath)).equals(bytes)).toBe(true);
  });

  it("refuses a file above the limit with a reason that names the limit", async () => {
    writeFileSync(configPath, Buffer.alloc(maxConfigBytes + 1, "a\n"));

    const error: unknown = await readConfigFile(configPath).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ConfigLimitError);
    expect(String(error)).toMatch(/^The file is larger than 64 KiB/);
  });

  // Its size is 0 for stat, as for a file that grows after a check of its size.
  it.skipIf(process.platform === "win32")("stops at the limit in a file with no end", async () => {
    await expect(readConfigFile("/dev/zero")).rejects.toBeInstanceOf(ConfigLimitError);
  });
});
