import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import type { ResolvedBinary } from "@app/binary/binaryResolution";
import type { AnalysisDependencies } from "./analysisDependencies";
import { recordOfState } from "./documentRecord";
import { runAndClassify } from "./runAndClassify";
import type { RunResult } from "./runCddCheck";

const configDir = join("/", "workspace");
const configPath = join(configDir, "cdd.config.yaml");
const binaryPath = join("/", "opt", "bin", "cdd");
const endedRun: RunResult = {
  stdout: "",
  stderr: "",
  exitCode: 0,
  durationMs: 12,
  wasKilled: false,
  startError: undefined,
  stopReason: undefined,
};

const fileEntry = { path: "order.ts", language: "typescript", units: [] };
const readableReport = JSON.stringify({ blocked: false, partial: false, files: [fileEntry] });
const reportWithRenamedField = JSON.stringify({ blocked: false, partial: false, items: [] });

const discovered: ResolvedBinary = {
  kind: "resolved",
  binaryPath,
  untested: { versionToken: "v0.7.0", isConfigured: false },
};
const configured: ResolvedBinary = {
  kind: "resolved",
  binaryPath,
  untested: { versionToken: "v0.7.0", isConfigured: true },
};
const tested: ResolvedBinary = { kind: "resolved", binaryPath };

describe("runAndClassify with a release newer than the tested range", () => {
  let events: unknown[][];

  function recordOf(binary: ResolvedBinary, result: Partial<RunResult>) {
    const record = (...event: unknown[]) => void events.push(event);
    const ignore = () => undefined;
    const dependencies: AnalysisDependencies = {
      configResolver: { resolve: () => Promise.resolve({ kind: "no-config" }) },
      binaryResolver: {
        resolve: () => Promise.resolve(binary),
        clearCache: (cause) => record("clearCache", cause),
      },
      runCheck: () => Promise.resolve({ kind: "completed", result: { ...endedRun, ...result } }),
      notify: {
        noBinary: () => record("noBinary"),
        invalidBinary: (failureClass) => record("invalidBinary", failureClass),
        unsupportedBinary: (unsupported) => record("unsupportedBinary", unsupported),
        configNotValid: () => record("configNotValid"),
        outputFileConfigured: () => record("outputFileConfigured"),
      },
      log: { info: ignore, error: ignore },
    };
    const documentPath = join(configDir, "order.ts");
    const { signal } = new AbortController();
    const target = { documentPath, workspaceFolderPath: configDir, signal };
    const config = { kind: "resolved" as const, configDir, configPath };
    return runAndClassify({ target, config, binary }, dependencies);
  }

  beforeEach(() => {
    events = [];
  });

  it("measures the file when the report did not change", async () => {
    expect(await recordOf(discovered, { stdout: readableReport })).toEqual(
      recordOfState("measured"),
    );
    expect(events).toEqual([]);
  });

  it("gives unsupported-binary for a report with a renamed field", async () => {
    expect(await recordOf(discovered, { stdout: reportWithRenamedField })).toEqual({
      ...recordOfState("unsupported-binary"),
      detail: "v0.7.0",
    });
    expect(events).toEqual([
      ["clearCache", "report-not-readable"],
      ["unsupportedBinary", { kind: "unsupported-binary", binaryPath, versionToken: "v0.7.0" }],
    ]);
  });

  it("gives invalid-binary for such a report of the binary in cdd.binaryPath", async () => {
    expect(await recordOf(configured, { stdout: reportWithRenamedField })).toEqual(
      recordOfState("invalid-binary"),
    );
    expect(events).toEqual([
      ["clearCache", "report-not-readable"],
      ["invalidBinary", "unsupported-version"],
    ]);
  });

  it("gives unsupported-binary for a flag that the release does not know", async () => {
    const result = { stderr: "cdd: unknown flag: --explain\n", exitCode: 1 };

    expect((await recordOf(discovered, result))?.state).toBe("unsupported-binary");
  });

  it.each([
    ["the file was deleted", "cdd: order.ts: no such file or directory"],
    ["the file is not readable", "cdd: analyze order.ts: open order.ts: permission denied"],
    ["the configuration was deleted", "cdd: config: stat cdd.config.yaml: no such file"],
    ["the configuration is not readable", "cdd: config: open cdd.config.yaml: permission denied"],
  ])("gives error and does not blame the version when %s", async (_case, errorLine) => {
    const result = { stderr: `${errorLine}\n`, exitCode: 1 };

    expect(await recordOf(discovered, result)).toEqual(recordOfState("error"));
    expect(events).toEqual([]);
  });

  it("gives error for a run that was stopped at the time limit", async () => {
    const stopped = { exitCode: null, wasKilled: true, stopReason: "too long" };

    expect(await recordOf(discovered, stopped)).toEqual(recordOfState("error"));
    expect(events).toEqual([]);
  });

  it("gives error for a run that cannot start", async () => {
    const startError = Object.assign(new Error("spawn EACCES"), { code: "EACCES" });

    expect(await recordOf(discovered, { exitCode: null, startError })).toEqual(
      recordOfState("error"),
    );
    expect(events).toEqual([["clearCache", "run-start-failed"]]);
  });

  it("gives error and the configuration notice for a configuration error", async () => {
    const result = { stderr: "cdd: config: a.yaml: yaml: line 2\n", exitCode: 1 };

    expect(await recordOf(discovered, result)).toEqual(recordOfState("error"));
    expect(events).toEqual([["configNotValid"]]);
  });

  it("gives error for a report that a tested release wrote wrong", async () => {
    expect(await recordOf(tested, { stdout: reportWithRenamedField })).toEqual(
      recordOfState("error"),
    );
    expect(events).toEqual([]);
  });
});
