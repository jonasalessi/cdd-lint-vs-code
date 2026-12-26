import { createHash } from "node:crypto";
import { EventEmitter } from "node:events";
import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ExecFileFunction } from "@app/binary/validateBinary";
import { buildTarGz } from "@app/install/archiveFixtures";
import type { HttpsGetFunction } from "@app/install/downloadTypes";
import { createHttpsGetFake, type FakeRoute } from "@app/install/httpsGetFake";
import {
  binaryContent,
  existingBinaryIsValid,
  goodTarEntries,
  noBinaryIsValid,
  storageContentOf,
  writeStorageFile,
} from "@app/install/installTestSupport";
import { latestReleaseUrl } from "./latestReleaseTag";
import { checksumsUrlOf } from "./updateAssetOf";
import { skippedTagKey } from "./skippedVersion";
import { checkForUpdate } from "./updateFlow";
import { checkIntervalMs, lastCheckKey } from "./updateSchedule";
import type { UpdateFlow, UpdateMode } from "./updateTypes";

type Ask = { message: string; actions: string[] };

type FlowOptions = {
  mode?: UpdateMode;
  answer?: string;
  binaryPath?: string;
  binaryPathSetting?: string;
  execFile?: ExecFileFunction;
  httpsGet?: HttpsGetFunction;
};

const assetName = "cdd_0.7.1_linux_amd64.tar.gz";
const assetUrl = `https://github.com/jonasalessi/cdd-lint/releases/download/v0.7.1/${assetName}`;
const archive = buildTarGz(goodTarEntries);
const archiveSha256 = createHash("sha256").update(archive).digest("hex");
const tagLocation = (tag: string) => `https://github.com/jonasalessi/cdd-lint/releases/tag/${tag}`;

function releaseRoutes(sha256 = archiveSha256): Record<string, FakeRoute> {
  return {
    [latestReleaseUrl]: { status: 302, location: tagLocation("v0.7.1") },
    [checksumsUrlOf("v0.7.1")]: { status: 200, body: Buffer.from(`${sha256}  ${assetName}\n`) },
    [assetUrl]: { status: 200, body: archive },
  };
}

const notStagedBinaryIsValid: ExecFileFunction = (file, args, options, callback) =>
  (file.includes("staging-") ? noBinaryIsValid : existingBinaryIsValid)(
    file,
    args,
    options,
    callback,
  );

describe("checkForUpdate", () => {
  let tempDir: string;
  let storageDir: string;
  let managedPath: string;
  let routes: Record<string, FakeRoute>;
  let requestedUrls: string[];
  let storedValues: Map<string, unknown>;
  let asks: Ask[];
  let informations: string[];
  let logLines: string[];
  let updatedEvents: number;
  let executedFiles: string[];

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "cdd-update-"));
    storageDir = join(tempDir, "globalStorage");
    managedPath = join(storageDir, "bin", "v0.7.0", "cdd");
    await writeStorageFile(storageDir, "bin/v0.7.0/cdd", "pinned binary");
    routes = releaseRoutes();
    requestedUrls = [];
    storedValues = new Map();
    asks = [];
    informations = [];
    logLines = [];
    updatedEvents = 0;
    executedFiles = [];
  });

  afterEach(() => rm(tempDir, { recursive: true, force: true }));

  function flowWith(options: FlowOptions = {}): UpdateFlow {
    const fake = createHttpsGetFake(routes);
    requestedUrls = fake.requestedUrls;
    const execFile = options.execFile ?? existingBinaryIsValid;
    return {
      storageDir,
      platform: "linux",
      arch: "x64",
      httpsGet: options.httpsGet ?? fake.httpsGet,
      execFile: (file, args, runOptions, callback) => {
        executedFiles.push(file);
        return execFile(file, args, runOptions, callback);
      },
      mode: options.mode ?? "prompt",
      homeDir: join(tempDir, "home"),
      state: {
        get: (key) => storedValues.get(key),
        update: (key, value) => Promise.resolve(void storedValues.set(key, value)),
      },
      now: () => 1_000,
      resolveBinaryPath: () => Promise.resolve(options.binaryPath ?? managedPath),
      getBinaryPathSetting: () => options.binaryPathSetting ?? "",
      ask: (message, actions) => {
        asks.push({ message, actions });
        return Promise.resolve(options.answer);
      },
      onUpdated: () => void (updatedEvents += 1),
      showInformation: (message) => void informations.push(message),
      log: (message) => void logLines.push(message),
    };
  }

  async function expectNoUpdate(): Promise<void> {
    expect(asks).toEqual([]);
    expect(informations).toEqual([]);
    expect(updatedEvents).toBe(0);
    expect(await storageContentOf(join(storageDir, "bin"))).toEqual({
      "v0.7.0/": "",
      "v0.7.0/cdd": "pinned binary",
    });
  }

  it("requirement 1: sends no request when cdd.updates is off", async () => {
    await checkForUpdate(flowWith({ mode: "off" }));

    expect(requestedUrls).toEqual([]);
    expect(storedValues.size).toBe(0);
    await expectNoUpdate();
  });

  it("requirement 1: checks again when the date of the last check is in the future", async () => {
    const checkedAt = 1_000 + 30 * checkIntervalMs;
    storedValues.set(lastCheckKey, { checkedAt, latestTag: "v0.7.0" });

    await checkForUpdate(flowWith());

    expect(requestedUrls).toEqual([latestReleaseUrl]);
    expect(asks.map((ask) => ask.message)).toEqual(["CDD v0.7.1 is available."]);
  });

  it("requirement 1: sends no request and shows nothing when another window does the check", async () => {
    await checkForUpdate(flowWith());
    asks = [];
    storedValues = new Map();

    await checkForUpdate(flowWith());

    expect(requestedUrls).toEqual([]);
    expect(logLines).toEqual([]);
    await expectNoUpdate();
  });

  it("requirement 3: offers a later release with the actions Update and Skip this version", async () => {
    await checkForUpdate(flowWith());

    expect(asks).toEqual([
      { message: "CDD v0.7.1 is available.", actions: ["Update", "Skip this version"] },
    ]);
    expect(requestedUrls).toEqual([latestReleaseUrl]);
  });

  it("requirement 3: shows nothing for a release out of the supported range", async () => {
    routes[latestReleaseUrl] = { status: 302, location: tagLocation("v0.8.0") };

    await checkForUpdate(flowWith());

    await expectNoUpdate();
  });

  it("offers v0.7.9 to a managed binary of v0.7.0", async () => {
    routes[latestReleaseUrl] = { status: 302, location: tagLocation("v0.7.9") };

    await checkForUpdate(flowWith());

    expect(asks.map((ask) => ask.message)).toEqual(["CDD v0.7.9 is available."]);
  });

  it("installs the release into its own folder after Update, and keeps the old folder", async () => {
    await checkForUpdate(flowWith({ answer: "Update" }));

    expect(updatedEvents).toBe(1);
    expect(informations).toEqual(["CDD v0.7.1 is installed."]);
    expect(await storageContentOf(join(storageDir, "bin"))).toEqual({
      "v0.7.0/": "",
      "v0.7.0/cdd": "pinned binary",
      "v0.7.1/": "",
      "v0.7.1/cdd": binaryContent,
    });
  });

  it.skipIf(process.platform === "win32")(
    "follows the link of a binary on PATH to tell that it comes from Homebrew",
    async () => {
      const cellarPath = join(tempDir, "Cellar", "cdd", "bin", "cdd");
      const linkPath = join(tempDir, "bin", "cdd");
      await writeStorageFile(tempDir, "Cellar/cdd/bin/cdd", "brew binary");
      await mkdir(dirname(linkPath), { recursive: true });
      await symlink(cellarPath, linkPath);

      await checkForUpdate(flowWith({ binaryPath: linkPath }));

      expect(asks.map((ask) => ask.message)).toEqual([
        "CDD v0.7.1 is available. Upgrade it with `brew upgrade cdd`.",
      ]);
    },
  );

  it("updates a managed binary that is older than the supported range", async () => {
    const tooOldUntilUpdated: ExecFileFunction = (file, args, options, callback) =>
      file === managedPath
        ? callback(null, "cdd v0.4.0\n", "")
        : existingBinaryIsValid(file, args, options, callback);

    await checkForUpdate(flowWith({ mode: "auto", execFile: tooOldUntilUpdated }));

    expect(updatedEvents).toBe(1);
    expect(informations).toEqual(["CDD v0.7.1 is installed."]);
  });

  it("installs with no question in the auto mode", async () => {
    await checkForUpdate(flowWith({ mode: "auto" }));

    expect(asks).toEqual([]);
    expect(updatedEvents).toBe(1);
  });

  it("requirement 4: Skip this version stops the offer of that version", async () => {
    await checkForUpdate(flowWith({ answer: "Skip this version" }));
    expect(storedValues.get(skippedTagKey)).toBe("v0.7.1");
    asks = [];

    await checkForUpdate(flowWith());

    await expectNoUpdate();
  });

  it("requirement 5: checks the SHA-256 before the extraction and runs no staged binary", async () => {
    routes = releaseRoutes("0".repeat(64));

    await checkForUpdate(flowWith({ mode: "auto" }));

    await expectNoUpdate();
    expect(executedFiles.filter((file) => file.includes("staging-"))).toEqual([]);
    expect(logLines).toHaveLength(1);
    expect(logLines[0]).toContain("CDD v0.7.1 was not installed: [X4002] ");
    expect(logLines[0]).toContain(`The SHA-256 of ${assetName} is not equal`);
  });

  it("requirement 5: does not switch to a new binary whose cdd version fails", async () => {
    await checkForUpdate(flowWith({ mode: "auto", execFile: notStagedBinaryIsValid }));

    await expectNoUpdate();
    expect(executedFiles.filter((file) => file.includes("staging-"))).toHaveLength(1);
  });

  it.each([
    ["the checksums file", checksumsUrlOf("v0.7.1")],
    ["the archive", assetUrl],
  ])("requirement 7: keeps the binary and shows nothing when %s fails", async (_file, url) => {
    routes[url] = { status: 404 };

    await checkForUpdate(flowWith({ mode: "auto" }));

    await expectNoUpdate();
    expect(logLines).toHaveLength(1);
  });

  it("requirement 7: keeps the current binary and shows nothing with no network", async () => {
    const noNetwork: HttpsGetFunction = () => {
      const request = new EventEmitter();
      setImmediate(() => request.emit("error", new Error("getaddrinfo ENOTFOUND github.com")));
      return request;
    };

    await checkForUpdate(flowWith({ httpsGet: noNetwork }));

    await expectNoUpdate();
    expect(logLines).toHaveLength(1);
    expect(logLines[0]).toContain("[X5001] Update check failed: getaddrinfo ENOTFOUND github.com");
  });

  it("requirement 10: never replaces a binary from PATH and names its upgrade command", async () => {
    const brewBinary = join(tempDir, "opt", "homebrew", "bin", "cdd");
    await writeStorageFile(tempDir, "opt/homebrew/bin/cdd", "Homebrew binary");

    await checkForUpdate(flowWith({ mode: "auto", binaryPath: brewBinary, answer: "Update" }));

    expect(asks).toEqual([
      {
        message: "CDD v0.7.1 is available. Upgrade it with `brew upgrade cdd`.",
        actions: ["Skip this version"],
      },
    ]);
    expect(requestedUrls).toEqual([latestReleaseUrl]);
    expect(updatedEvents).toBe(0);
  });

  it.each(["prompt", "auto"] as const)(
    "requirement 10: never replaces a binary from cdd.binaryPath in the managed folder with %s",
    async (mode) => {
      await checkForUpdate(flowWith({ mode, binaryPathSetting: managedPath, answer: "Update" }));

      expect(asks).toEqual([
        {
          message:
            "CDD v0.7.1 is available. Upgrade it from https://github.com/jonasalessi/cdd-lint/releases.",
          actions: ["Skip this version"],
        },
      ]);
      expect(requestedUrls).toEqual([latestReleaseUrl]);
      asks = [];
      await expectNoUpdate();
    },
  );

  it("checks nothing when no valid binary is in use", async () => {
    await checkForUpdate(flowWith({ binaryPath: join(tempDir, "missing", "cdd") }));

    expect(requestedUrls).toEqual([]);
    await expectNoUpdate();
  });
});
