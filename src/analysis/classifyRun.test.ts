import { describe, expect, it } from "vitest";
import { classifyRun } from "./classifyRun";
import type { CddFile, CddReport, CddUnit } from "./report";
import type { RunResult } from "./runCddCheck";
import type { RunFailure } from "./runFailure";

const relativePath = "src/order.ts";

const unit: CddUnit = {
  name: "Order",
  kind: "class",
  files: [relativePath],
  line: 1,
  col: 8,
  side: "production",
  total: 11,
  limit: 10,
  status: "violation",
  items: [{ id: "conditional_branch", count: 4, points: 1, subtotal: 4 }],
};

const documentUnit = { ...unit, occurrences: undefined, isDeclaredInDocument: true };

function fileEntry(changes: Partial<CddFile> = {}): CddFile {
  return { path: relativePath, language: "typescript", units: [unit], ...changes };
}

function reportJson(changes: Partial<CddReport> = {}): string {
  const report: CddReport = {
    root: ".",
    blocked: false,
    filter: "all",
    explain: false,
    partial: false,
    elapsed_ms: 7,
    files: [fileEntry()],
    uncovered: [],
    summary: { units: 1, violations: 1, at_limit: 0 },
    ...changes,
  };
  return JSON.stringify(report);
}

function runResult(changes: Partial<RunResult> = {}): RunResult {
  return {
    stdout: "",
    stderr: "",
    exitCode: 0,
    durationMs: 10,
    wasKilled: false,
    startError: undefined,
    stopReason: undefined,
    ...changes,
  };
}

function classifyError(error: RunFailure) {
  return classifyRun(runResult({ stdout: JSON.stringify({ error }), exitCode: 1 }), relativePath);
}

describe("classifyRun", () => {
  describe("rule 1: the process was killed or did not start", () => {
    it("gives failed for a killed run, also with a valid report", () => {
      const run = runResult({ stdout: reportJson(), wasKilled: true, exitCode: null });

      expect(classifyRun(run, relativePath)).toEqual({ kind: "failed" });
    });

    it("gives failed for a start error", () => {
      const startError: NodeJS.ErrnoException = Object.assign(new Error("spawn cdd ENOENT"), {
        code: "ENOENT",
      });
      const run = runResult({ startError, exitCode: null });

      expect(classifyRun(run, relativePath)).toEqual({ kind: "failed" });
    });
  });

  describe("rule 2: valid report with partial true", () => {
    it("gives not-measured and ignores exit code 2", () => {
      const run = runResult({
        stdout: reportJson({ partial: true, files: [] }),
        stderr: "cdd: timeout of 1ns elapsed; 0 files analyzed, 0 skipped",
        exitCode: 2,
      });

      expect(classifyRun(run, relativePath)).toEqual({ kind: "not-measured", reason: "partial" });
    });

    it("has priority over the file entry", () => {
      const run = runResult({ stdout: reportJson({ partial: true }) });

      expect(classifyRun(run, relativePath)).toEqual({ kind: "not-measured", reason: "partial" });
    });
  });

  describe("rule 3: valid report with no unit that has code in the file", () => {
    it("gives measured with zero units for an empty files array", () => {
      const run = runResult({ stdout: reportJson({ files: [] }) });

      expect(classifyRun(run, relativePath)).toEqual({
        kind: "measured",
        units: [],
        blocked: false,
      });
    });

    it("gives measured with zero units and blocked false when only another file has units", () => {
      const otherUnit = { ...unit, files: ["src/other.ts"] };
      const otherFile = fileEntry({ path: "src/other.ts", units: [otherUnit] });
      const run = runResult({ stdout: reportJson({ blocked: true, files: [otherFile] }) });

      expect(classifyRun(run, relativePath)).toEqual({
        kind: "measured",
        units: [],
        blocked: false,
      });
    });
  });

  describe("rule 4: the file entry has warnings", () => {
    it("gives not-measured with the warnings", () => {
      const warnings = ["syntax error at 3:14"];
      const run = runResult({
        stdout: reportJson({ files: [fileEntry({ units: [], warnings })] }),
      });

      expect(classifyRun(run, relativePath)).toEqual({
        kind: "not-measured",
        reason: "file-warnings",
        warnings,
      });
    });

    it("does not apply to an empty warnings array", () => {
      const run = runResult({ stdout: reportJson({ files: [fileEntry({ warnings: [] })] }) });

      expect(classifyRun(run, relativePath).kind).toBe("measured");
    });
  });

  describe("rule 5: valid report, all other cases", () => {
    it("gives measured with the units and blocked false", () => {
      const run = runResult({ stdout: reportJson(), stderr: "warning: V6 [warning]: limit" });

      expect(classifyRun(run, relativePath)).toEqual({
        kind: "measured",
        units: [documentUnit],
        blocked: false,
      });
    });

    it("gives measured with blocked true and ignores exit code 1", () => {
      const run = runResult({ stdout: reportJson({ blocked: true }), exitCode: 1 });

      expect(classifyRun(run, relativePath)).toEqual({
        kind: "measured",
        units: [documentUnit],
        blocked: true,
      });
    });

    it("gives a unit declared in another file that has code in the file", () => {
      const spanningUnit = { ...unit, files: ["src/base.ts", relativePath] };
      const baseFile = fileEntry({ path: "src/base.ts", units: [spanningUnit] });
      const run = runResult({ stdout: reportJson({ files: [baseFile] }) });

      expect(classifyRun(run, relativePath)).toMatchObject({
        kind: "measured",
        units: [{ name: "Order", isDeclaredInDocument: false }],
      });
    });
  });

  describe("rule 6: the error document says why there is no report", () => {
    it("gives not-applicable for a file that the configuration does not cover", () => {
      const message = "src/order.ts is excluded by the configuration";

      expect(classifyError({ message })).toEqual({ kind: "not-applicable" });
    });

    it("gives config-error for a configuration that is not valid", () => {
      const message = "cdd.config.yaml\nV6 [error]: limit 0 must be >= 1";

      expect(classifyError({ code: "E1002", message })).toEqual({ kind: "config-error" });
    });

    it("gives failed for a configuration that was deleted during the run", () => {
      expect(classifyError({ code: "E1001", message: "cdd.config.yaml" })).toEqual({
        kind: "failed",
      });
    });
  });

  describe("rule 7: all other cases", () => {
    it("gives failed when cdd did not explain the failure", () => {
      const run = runResult({ stderr: "panic: unexpected\n", exitCode: 2 });

      expect(classifyRun(run, relativePath)).toEqual({ kind: "failed" });
    });

    it("gives failed for stdout that is not JSON", () => {
      const run = runResult({ stdout: "Report written to cdd-report.json\n" });

      expect(classifyRun(run, relativePath)).toEqual({ kind: "failed" });
    });

    it("gives failed for a report that fails validation", () => {
      const invalidReport = reportJson().replace('"total":11', '"total":"11"');
      const run = runResult({ stdout: invalidReport });

      expect(invalidReport).toContain('"total":"11"');
      expect(classifyRun(run, relativePath)).toEqual({ kind: "failed" });
    });
  });
});
