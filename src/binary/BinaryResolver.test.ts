import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BinaryResolver, type CacheClearCause } from "./BinaryResolver";
import {
  createExecFileFake,
  exitOneResponse,
  notExecutableResponse,
  notFoundResponse,
  timeoutResponse,
  validResponse,
  type ExecFileFake,
  type FakeResponse,
} from "./execFileFake";
import { managedBinaryPath } from "./managedBinaryPath";

const hostPlatform = process.platform;

function executableName(name: string): string {
  return hostPlatform === "win32" ? `${name}.exe` : name;
}

describe("BinaryResolver", () => {
  let root: string;
  let pathDirectory: string;
  let storageDir: string;
  let configuredPath: string;
  let cddOnPath: string;
  let cddLintOnPath: string;
  let managedPath: string;
  let binaryPathSetting: string;
  let fake: ExecFileFake;
  let infoMessages: string[];
  let warnMessages: string[];

  function createResolver(): BinaryResolver {
    return new BinaryResolver({
      execFile: fake.execFile,
      getBinaryPathSetting: () => binaryPathSetting,
      getPathValue: () => pathDirectory,
      platform: hostPlatform,
      storageDir,
      log: {
        info: (message) => infoMessages.push(message),
        warn: (message) => warnMessages.push(message),
      },
    });
  }

  function putOnPath(filePath: string, response: FakeResponse): void {
    writeFileSync(filePath, "");
    fake.respond(filePath, response);
  }

  function installManaged(version: string): string {
    const filePath = managedBinaryPath({ storageDir, platform: hostPlatform }, version);
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, "");
    fake.respond(filePath, validResponse);
    return filePath;
  }

  function deleteFile(filePath: string): void {
    rmSync(filePath);
    fake.respond(filePath, notFoundResponse);
  }

  function startedFiles(): string[] {
    return fake.calls.map((call) => call.file);
  }

  beforeEach(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), "cdd-resolver-")));
    pathDirectory = join(root, "path");
    storageDir = join(root, "storage");
    mkdirSync(pathDirectory);
    configuredPath = join(root, "configured", "cdd");
    cddOnPath = join(pathDirectory, executableName("cdd"));
    cddLintOnPath = join(pathDirectory, executableName("cdd-lint"));
    managedPath = managedBinaryPath({ storageDir, platform: hostPlatform });
    binaryPathSetting = "";
    fake = createExecFileFake();
    infoMessages = [];
    warnMessages = [];
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  describe("the order of the four candidates", () => {
    beforeEach(() => {
      putOnPath(cddOnPath, validResponse);
      putOnPath(cddLintOnPath, validResponse);
      fake.respond(managedPath, validResponse);
      fake.respond(configuredPath, validResponse);
    });

    it("uses cdd.binaryPath first", async () => {
      binaryPathSetting = configuredPath;

      expect(await createResolver().resolve()).toEqual({
        kind: "resolved",
        binaryPath: configuredPath,
      });
      expect(startedFiles()).toEqual([configuredPath]);
    });

    it("uses cdd on PATH second", async () => {
      expect(await createResolver().resolve()).toEqual({ kind: "resolved", binaryPath: cddOnPath });
      expect(startedFiles()).toEqual([cddOnPath]);
    });

    it("uses cdd-lint on PATH third", async () => {
      rmSync(cddOnPath);

      expect(await createResolver().resolve()).toEqual({
        kind: "resolved",
        binaryPath: cddLintOnPath,
      });
      expect(startedFiles()).toEqual([cddLintOnPath]);
    });

    it("uses the managed binary last", async () => {
      rmSync(cddOnPath);
      rmSync(cddLintOnPath);

      expect(await createResolver().resolve()).toEqual({
        kind: "resolved",
        binaryPath: managedPath,
      });
      expect(startedFiles()).toEqual([managedPath]);
    });

    it("uses the newest valid version folder of the managed binary", async () => {
      rmSync(cddOnPath);
      rmSync(cddLintOnPath);
      const location = { storageDir, platform: hostPlatform };
      const brokenUpdate = managedBinaryPath(location, "v0.7.2");
      const update = managedBinaryPath(location, "v0.7.1");
      [brokenUpdate, update, managedPath].forEach((path) =>
        mkdirSync(dirname(path), { recursive: true }),
      );
      fake.respond(brokenUpdate, exitOneResponse);
      fake.respond(update, validResponse);

      expect(await createResolver().resolve()).toEqual({ kind: "resolved", binaryPath: update });
      expect(startedFiles()).toEqual([brokenUpdate, update]);
    });

    it("tries the three automatic candidates in order when each one is invalid", async () => {
      fake.respond(cddOnPath, exitOneResponse);
      fake.respond(cddLintOnPath, timeoutResponse);
      fake.respond(managedPath, notExecutableResponse);

      expect(await createResolver().resolve()).toEqual({ kind: "no-binary" });
      expect(startedFiles()).toEqual([cddOnPath, cddLintOnPath, managedPath]);
    });
  });

  describe("an invalid cdd.binaryPath", () => {
    beforeEach(() => {
      putOnPath(cddOnPath, validResponse);
      putOnPath(cddLintOnPath, validResponse);
      fake.respond(managedPath, validResponse);
    });

    it("stops the search", async () => {
      binaryPathSetting = configuredPath;
      fake.respond(configuredPath, exitOneResponse);

      expect(await createResolver().resolve()).toEqual({
        kind: "invalid-binary",
        failureClass: "not-cdd",
      });
      expect(startedFiles()).toEqual([configuredPath]);
    });

    it("gives not-absolute for a relative value and starts no process", async () => {
      binaryPathSetting = join("bin", "cdd");

      expect(await createResolver().resolve()).toEqual({
        kind: "invalid-binary",
        failureClass: "not-absolute",
      });
      expect(startedFiles()).toEqual([]);
    });

    it.each([
      ["not-found", { error: { code: "ENOENT" } }],
      ["not-executable", notExecutableResponse],
      ["timeout", timeoutResponse],
      ["not-cdd", { stdout: "git version 2.45.0\n" }],
    ] as const)("gives the failure class %s", async (failureClass, response) => {
      binaryPathSetting = configuredPath;
      fake.respond(configuredPath, response);

      expect(await createResolver().resolve()).toEqual({ kind: "invalid-binary", failureClass });
    });

    it("gives the outdated version and does not use a valid cdd on PATH", async () => {
      binaryPathSetting = configuredPath;
      fake.respond(configuredPath, { stdout: "cdd v0.6.0\n" });

      expect(await createResolver().resolve()).toEqual({
        kind: "outdated-binary",
        binaryPath: configuredPath,
        versionToken: "v0.6.0",
        isConfigured: true,
      });
      expect(startedFiles()).toEqual([configuredPath]);
    });
  });

  describe("an invalid automatic candidate", () => {
    it("continues from an invalid cdd on PATH to cdd-lint", async () => {
      putOnPath(cddOnPath, { stdout: "cdd v0.0.9\n" });
      putOnPath(cddLintOnPath, validResponse);

      expect(await createResolver().resolve()).toEqual({
        kind: "resolved",
        binaryPath: cddLintOnPath,
      });
      expect(startedFiles()).toEqual([cddOnPath, cddLintOnPath]);
    });

    it("falls back to the managed binary from a cdd on PATH from v0.8.0 up", async () => {
      putOnPath(cddOnPath, { stdout: "cdd v0.8.0\n" });
      mkdirSync(dirname(managedPath), { recursive: true });
      fake.respond(managedPath, validResponse);

      expect(await createResolver().resolve()).toEqual({
        kind: "resolved",
        binaryPath: managedPath,
      });
      expect(infoMessages).toContain(
        `Binary candidate cdd on PATH (${cddOnPath}): unsupported-version`,
      );
      expect(warnMessages).toEqual([]);
    });

    it("logs the failure class of each invalid candidate", async () => {
      putOnPath(cddOnPath, { stdout: "cdd v0.0.9\n" });
      fake.respond(managedPath, timeoutResponse);

      await createResolver().resolve();

      expect(infoMessages).toEqual([
        `Binary candidate cdd on PATH (${cddOnPath}): unsupported-version`,
        "Binary candidate cdd-lint on PATH: not-found",
        `Binary candidate managed binary (${managedPath}): timeout`,
      ]);
    });

    it("gives no-binary when no candidate exists", async () => {
      expect(await createResolver().resolve()).toEqual({ kind: "no-binary" });
      expect(startedFiles()).toEqual([managedPath]);
    });

    it("gives the first outdated version when each one is earlier than v0.7.0", async () => {
      putOnPath(cddOnPath, { stdout: "cdd v0.4.1\n" });
      putOnPath(cddLintOnPath, { stdout: "cdd v0.4.0\n" });

      expect(await createResolver().resolve()).toEqual({
        kind: "outdated-binary",
        binaryPath: cddOnPath,
        versionToken: "v0.4.1",
        isConfigured: false,
      });
    });

    it("gives the outdated managed binary that is the only one that runs", async () => {
      mkdirSync(dirname(managedPath), { recursive: true });
      fake.respond(managedPath, { stdout: "cdd v0.4.0\n" });

      expect(await createResolver().resolve()).toEqual({
        kind: "outdated-binary",
        binaryPath: managedPath,
        versionToken: "v0.4.0",
        isConfigured: false,
      });
    });
  });

  describe("a release newer than the tested range", () => {
    const newerResponse: FakeResponse = { stdout: "cdd v0.8.0\n" };

    function newerBinary(binaryPath: string, isConfigured: boolean) {
      return {
        kind: "resolved",
        binaryPath,
        untested: { versionToken: "v0.8.0", isConfigured },
      };
    }

    it("is used when no candidate is valid, also from the cache", async () => {
      putOnPath(cddOnPath, newerResponse);
      const resolver = createResolver();

      expect(await resolver.resolve()).toEqual(newerBinary(cddOnPath, false));
      expect(await resolver.resolve()).toEqual(newerBinary(cddOnPath, false));
      expect(startedFiles()).toEqual([cddOnPath, managedPath]);
    });

    it("wins over an earlier unsupported release that comes first", async () => {
      putOnPath(cddOnPath, { stdout: "cdd v0.4.0\n" });
      putOnPath(cddLintOnPath, newerResponse);

      expect(await createResolver().resolve()).toEqual(newerBinary(cddLintOnPath, false));
    });

    it("is used from cdd.binaryPath, also when a valid cdd is on PATH", async () => {
      putOnPath(cddOnPath, validResponse);
      fake.respond(configuredPath, newerResponse);
      binaryPathSetting = configuredPath;

      expect(await createResolver().resolve()).toEqual(newerBinary(configuredPath, true));
    });

    it("logs one warning with the path and the version", async () => {
      putOnPath(cddOnPath, newerResponse);

      await createResolver().resolve();

      expect(warnMessages).toEqual([
        `The extension uses ${cddOnPath}, but cdd v0.8.0 is newer than the tested range: ` +
          "v0.7.0 or later and earlier than v0.8.0",
      ]);
    });
  });

  it("logs a warning for a dev build and uses it", async () => {
    putOnPath(cddOnPath, { stdout: "cdd dev (unknown, unknown)\n" });

    expect(await createResolver().resolve()).toEqual({ kind: "resolved", binaryPath: cddOnPath });
    expect(warnMessages).toEqual([
      `Binary candidate cdd on PATH (${cddOnPath}) is a development build: dev`,
    ]);
  });

  describe("the cache", () => {
    it("starts the process one time for two resolutions with no change", async () => {
      putOnPath(cddOnPath, validResponse);
      const resolver = createResolver();

      const first = await resolver.resolve();
      const second = await resolver.resolve();

      expect(second).toEqual(first);
      expect(fake.calls).toHaveLength(1);
    });

    it("does not cache a failed resolution", async () => {
      const resolver = createResolver();

      expect(await resolver.resolve()).toEqual({ kind: "no-binary" });
      putOnPath(cddOnPath, validResponse);

      expect(await resolver.resolve()).toEqual({ kind: "resolved", binaryPath: cddOnPath });
    });

    it("does not cache an invalid cdd.binaryPath", async () => {
      binaryPathSetting = configuredPath;
      const resolver = createResolver();

      await resolver.resolve();
      await resolver.resolve();

      expect(startedFiles()).toEqual([configuredPath, configuredPath]);
    });

    it("resolves again after the cache is cleared", async () => {
      putOnPath(cddOnPath, validResponse);
      fake.respond(configuredPath, validResponse);
      const resolver = createResolver();
      await resolver.resolve();

      binaryPathSetting = configuredPath;
      resolver.clearCache("setting-changed");

      expect(await resolver.resolve()).toEqual({ kind: "resolved", binaryPath: configuredPath });
    });

    it("does not cache a resolution that started before the cache was cleared", async () => {
      putOnPath(cddOnPath, validResponse);
      fake.respond(configuredPath, validResponse);
      const resolver = createResolver();

      const staleResolution = resolver.resolve();
      binaryPathSetting = configuredPath;
      resolver.clearCache("setting-changed");
      await staleResolution;

      expect(await resolver.resolve()).toEqual({ kind: "resolved", binaryPath: configuredPath });
    });

    it("uses the newer managed binary after the folder of the cached one is deleted", async () => {
      const oldPath = installManaged("v0.7.0");
      const resolver = createResolver();
      expect(await resolver.resolve()).toEqual({ kind: "resolved", binaryPath: oldPath });

      const newPath = installManaged("v0.7.1");
      rmSync(dirname(oldPath), { recursive: true });

      expect(await resolver.resolve()).toEqual({ kind: "resolved", binaryPath: newPath });
    });

    it("gives not-found after the file of the cached cdd.binaryPath is deleted", async () => {
      putOnPath(cddOnPath, validResponse);
      binaryPathSetting = cddOnPath;
      const resolver = createResolver();
      await resolver.resolve();

      deleteFile(cddOnPath);

      expect(await resolver.resolve()).toEqual({
        kind: "invalid-binary",
        failureClass: "not-found",
      });
    });

    it("checks a binary that is back at the cached path after it was deleted", async () => {
      putOnPath(cddOnPath, validResponse);
      binaryPathSetting = cddOnPath;
      const resolver = createResolver();
      await resolver.resolve();
      deleteFile(cddOnPath);
      await resolver.resolve();

      putOnPath(cddOnPath, { stdout: "cdd v0.4.0\n" });

      expect(await resolver.resolve()).toEqual({
        kind: "outdated-binary",
        binaryPath: cddOnPath,
        versionToken: "v0.4.0",
        isConfigured: true,
      });
    });

    it("tells each listener the cause of a cache clear", () => {
      const causes: CacheClearCause[] = [];
      const resolver = createResolver();
      resolver.onDidClearCache((cause) => causes.push(cause));

      resolver.clearCache("setting-changed");
      resolver.clearCache("run-start-failed");

      expect(causes).toEqual(["setting-changed", "run-start-failed"]);
    });

    it("does not tell a listener after its subscription is disposed", () => {
      const causes: CacheClearCause[] = [];
      const resolver = createResolver();
      const subscription = resolver.onDidClearCache((cause) => causes.push(cause));

      subscription.dispose();
      resolver.clearCache("installation-completed");

      expect(causes).toEqual([]);
    });
  });
});
