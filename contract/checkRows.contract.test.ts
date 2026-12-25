import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { classifyRun } from "@app/analysis/classifyRun";
import { parseReport } from "@app/analysis/parseReport";
import type { RunResult } from "@app/analysis/runCddCheck";
import { parseFailure } from "@app/analysis/runFailure";
import type { RunOutcome } from "@app/analysis/runOutcome";
import { cddBinaryPath } from "./cddBinaryPath";
import { runCompletedCheck } from "./completedCheck";
import { copyFixture, removeFixtureCopy } from "./fixtureCopy";
import { runCdd } from "./runCdd";

type FixtureRun = {
  fixture: string;
  relativePath: string;
  configDir?: string;
};

type ReportRow = FixtureRun & {
  row: string;
  exitCode: number;
  outcome: unknown;
};

type ErrorRow = FixtureRun & {
  row: string;
  // The code is absent for a failure that is not in docs/errors.md of cdd-lint.
  code?: string;
  message: RegExp;
  outcome: RunOutcome;
};

type ClassifiedRun = { run: RunResult; outcome: RunOutcome };

const orderUnit = { name: "Order", kind: "class", files: ["src/order.ts"], line: 1 };
const anyNumber = expect.any(Number) as unknown;

const reportRows: ReportRow[] = [
  {
    row: "violation, blocking",
    fixture: "violation-blocking",
    relativePath: "src/order.ts",
    exitCode: 1,
    outcome: {
      kind: "measured",
      blocked: true,
      units: [{ ...orderUnit, status: "violation", limit: 5, total: 6 }],
    },
  },
  {
    row: "violation, not blocking",
    fixture: "violation-not-blocking",
    relativePath: "src/order.ts",
    exitCode: 0,
    outcome: {
      kind: "measured",
      blocked: false,
      units: [{ ...orderUnit, status: "violation", limit: 3, total: anyNumber }],
    },
  },
  {
    row: "no violation",
    fixture: "no-violation",
    relativePath: "src/order.ts",
    exitCode: 0,
    outcome: {
      kind: "measured",
      blocked: false,
      units: [{ ...orderUnit, status: "ok", limit: 10, total: anyNumber }],
    },
  },
  {
    row: "unit at its limit",
    fixture: "at-limit",
    relativePath: "src/order.ts",
    exitCode: 0,
    outcome: {
      kind: "measured",
      blocked: false,
      units: [{ ...orderUnit, status: "at_limit", limit: 6, total: 6 }],
    },
  },
  {
    row: "unit declared in another file, with methods in the file",
    fixture: "unit-across-files",
    relativePath: "order/order_total.go",
    exitCode: 0,
    outcome: {
      kind: "measured",
      blocked: false,
      units: [
        {
          name: "Order",
          kind: "struct",
          files: ["order/order.go", "order/order_total.go"],
          isDeclaredInDocument: false,
          line: 5,
          occurrences: [
            { item: "loop", path: "order/order_total.go", line: 5 },
            { item: "conditional_branch", path: "order/order_total.go", line: 6 },
          ],
        },
      ],
    },
  },
  {
    row: "methods of a type that no measured file declares",
    fixture: "type-not-measured",
    relativePath: "order/order_total.go",
    exitCode: 0,
    outcome: {
      kind: "measured",
      blocked: false,
      units: [
        {
          name: "Order",
          kind: "methods",
          files: ["order/order_total.go"],
          isDeclaredInDocument: true,
          line: 3,
          total: 2,
        },
      ],
    },
  },
  {
    row: "functions outside types",
    fixture: "unit-across-files",
    relativePath: "order/discount.go",
    exitCode: 0,
    outcome: {
      kind: "measured",
      units: [{ kind: "outside_types", isDeclaredInDocument: true, line: 3, total: 1 }],
    },
  },
  {
    row: "unit that is a whole file, named by the path of its file",
    fixture: "go-file-unit",
    relativePath: "order/discount.go",
    exitCode: 0,
    outcome: {
      kind: "measured",
      units: [{ name: "order/discount.go", kind: "file", files: ["order/discount.go"], total: 1 }],
    },
  },
  {
    row: "source file with a syntax error",
    fixture: "syntax-error",
    relativePath: "src/broken.ts",
    exitCode: 0,
    outcome: {
      kind: "not-measured",
      reason: "file-warnings",
      warnings: [expect.stringMatching(/^syntax error at \d+:\d+$/)],
    },
  },
  {
    row: "file with no code units",
    fixture: "no-code-units",
    relativePath: "src/empty.ts",
    exitCode: 0,
    outcome: { kind: "measured", units: [], blocked: false },
  },
  {
    row: "timeout of the configuration",
    fixture: "config-timeout",
    relativePath: "src/order.ts",
    exitCode: 2,
    outcome: { kind: "not-measured", reason: "partial" },
  },
];

const errorRows: ErrorRow[] = [
  {
    row: "file excluded by exclude",
    fixture: "file-excluded",
    relativePath: "src/excluded/order.ts",
    message: /^src\/excluded\/order\.ts is excluded by the configuration$/,
    outcome: { kind: "not-applicable" },
  },
  {
    row: "language not configured",
    fixture: "language-not-configured",
    relativePath: "src/main.go",
    message: /^src\/main\.go: no configured language claims this file$/,
    outcome: { kind: "not-applicable" },
  },
  {
    row: "file outside the configuration directory",
    fixture: "file-outside-config-dir",
    configDir: "project",
    relativePath: "../order.ts",
    message: /^\.\.\/order\.ts is outside \., the directory of the configuration$/,
    code: "E1003",
    outcome: { kind: "not-applicable" },
  },
  {
    row: "file does not exist",
    fixture: "file-missing",
    relativePath: "src/missing.ts",
    message: /^src\/missing\.ts: /,
    outcome: { kind: "failed" },
  },
  {
    row: "configuration missing",
    fixture: "config-missing",
    relativePath: "src/order.ts",
    message: /^cdd\.config\.yaml$/,
    code: "E1001",
    outcome: { kind: "failed" },
  },
  {
    row: "configuration is invalid YAML",
    fixture: "config-invalid-yaml",
    relativePath: "src/order.ts",
    message: /^cdd\.config\.yaml: yaml: /,
    code: "E1002",
    outcome: { kind: "config-error" },
  },
  {
    row: "configuration of version 1",
    fixture: "config-version-1",
    relativePath: "src/order.ts",
    message: /^cdd\.config\.yaml: version: got 1, want 2$/,
    code: "E1002",
    outcome: { kind: "config-error" },
  },
  {
    row: "configuration fails validation",
    fixture: "config-fails-validation",
    relativePath: "src/order.ts",
    message: /^cdd\.config\.yaml\nV\d+ \[error\]: /,
    code: "E1002",
    outcome: { kind: "config-error" },
  },
];

function orderRun(fixture: string): FixtureRun {
  return { fixture, relativePath: "src/order.ts" };
}

async function runInFixtureCopy(fixtureRun: FixtureRun): Promise<RunResult> {
  const copyDir = await copyFixture(fixtureRun.fixture);
  try {
    return await runCompletedCheck({
      configDir: join(copyDir, fixtureRun.configDir ?? "."),
      relativePath: fixtureRun.relativePath,
    });
  } finally {
    await removeFixtureCopy(copyDir);
  }
}

async function classifyFixture(fixtureRun: FixtureRun): Promise<ClassifiedRun> {
  const run = await runInFixtureCopy(fixtureRun);
  return { run, outcome: classifyRun(run, fixtureRun.relativePath) };
}

function cddLines(stderr: string): string[] {
  return stderr.split(/\r?\n/).filter((line) => line.startsWith("cdd: "));
}

describe("cdd check, rows of plan section 2.2 with a report on stdout", () => {
  it.each(reportRows)("$row", async (reportRow) => {
    const { run, outcome } = await classifyFixture(reportRow);

    expect(run.exitCode).toBe(reportRow.exitCode);
    expect(parseReport(run.stdout)).toBeDefined();
    expect(outcome).toMatchObject(reportRow.outcome as object);
  });

  it("violation, blocking: the report has blocked true", async () => {
    const run = await runInFixtureCopy(orderRun("violation-blocking"));

    expect(parseReport(run.stdout)).toMatchObject({ blocked: true, partial: false });
    expect(cddLines(run.stderr)).toEqual([]);
  });

  it("violation, blocking: each unit has the occurrences of --explain", async () => {
    const run = await runInFixtureCopy(orderRun("violation-blocking"));

    const occurrences = parseReport(run.stdout)?.files[0]?.units[0]?.occurrences ?? [];

    // Line 4 of the fixture is "    for (const item of items) {". The span is the keyword.
    expect(occurrences[0]).toMatchObject({
      item: "loop",
      path: "src/order.ts",
      line: 4,
      col: 5,
      end_line: 4,
      end_col: 8,
      count: 1,
      points: 1,
    });
    expect(occurrences.map((occurrence) => occurrence.item).sort()).toEqual([
      ...Array<string>(2).fill("conditional_branch"),
      "conditional_expression",
      ...Array<string>(2).fill("logical_operator"),
      "loop",
    ]);
  });

  it("violation, not blocking: a warning line on stderr is not a failure", async () => {
    const run = await runInFixtureCopy(orderRun("violation-not-blocking"));

    expect(run.stderr).toMatch(/^warning: /);
    expect(cddLines(run.stderr)).toEqual([]);
  });

  it("file with no code units: the report has an empty files array", async () => {
    const run = await runInFixtureCopy({ fixture: "no-code-units", relativePath: "src/empty.ts" });

    expect(parseReport(run.stdout)?.files).toEqual([]);
  });

  it("timeout of the configuration: the report is partial and stderr has an error line", async () => {
    const run = await runInFixtureCopy(orderRun("config-timeout"));

    expect(parseReport(run.stdout)?.partial).toBe(true);
    expect(cddLines(run.stderr).at(-1)).toMatch(
      /^cdd: \[E2002\] Analysis timeout: timeout of .+ elapsed; /,
    );
  });
});

describe("cdd check, rows of plan section 2.2 with an error", () => {
  it.each(errorRows)("$row", async (errorRow) => {
    const { run, outcome } = await classifyFixture(errorRow);

    expect(run.exitCode).toBe(1);
    const failure = parseFailure(run.stdout);
    expect(failure?.code).toBe(errorRow.code);
    expect(failure?.message).toMatch(errorRow.message);
    expect(outcome).toEqual(errorRow.outcome);
  });

  it("a flag that cdd does not know is invalid usage, also before --format", async () => {
    const run = await runCdd({
      binaryPath: cddBinaryPath(),
      cwd: process.cwd(),
      args: ["check", "--unknown", "--format", "json"],
    });

    expect(run.exitCode).toBe(1);
    expect(parseFailure(run.stdout)).toEqual(
      expect.objectContaining({ code: "E1003", message: "unknown flag: --unknown" }),
    );
  });
});

describe("cdd check, row of plan section 2.2 with reporter.outputFile", () => {
  it("reporter.outputFile is set: stdout is not a valid report", async () => {
    const run = await runInFixtureCopy(orderRun("output-file-configured"));

    expect(parseReport(run.stdout)).toBeUndefined();
  });
});
