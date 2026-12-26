import { describe, expect, it } from "vitest";
import { reportTooLarge } from "@app/problems/runProblems";
import { problemOfRun } from "./problemOfRun";
import type { RunOutcome } from "./runOutcome";
import { describeRun, describeRunProblem, type ClassifiedRun } from "./describeRun";
import type { RunResult } from "./runCddCheck";

const request = {
  binaryPath: "/opt/bin/cdd",
  configDir: "/project/app",
  relativePath: "src/order service.ts",
  signal: new AbortController().signal,
};

function classifiedRun(outcome: RunOutcome, result: Partial<RunResult> = {}): ClassifiedRun {
  const completeResult: RunResult = {
    stdout: "",
    stderr: "",
    exitCode: 0,
    durationMs: 12,
    wasKilled: false,
    startError: undefined,
    stopReason: undefined,
    ...result,
  };
  const finishedRun = { request, result: completeResult, outcome };
  return { ...finishedRun, problem: problemOfRun(finishedRun) };
}

describe("describeRun", () => {
  it("names the binary, the working directory, the arguments, the duration, the exit code and the outcome", () => {
    const run = classifiedRun({ kind: "measured", units: [], blocked: false }, { exitCode: 1 });

    expect(describeRun(run)).toBe(
      'Run /opt/bin/cdd ["check","--all","--explain","--format","json","--","src/order service.ts"] ' +
        "in /project/app: 12 ms, exit code 1, outcome measured",
    );
  });

  it("names a run that has no exit code", () => {
    const run = classifiedRun({ kind: "failed" }, { exitCode: null, wasKilled: true });

    expect(describeRun(run)).toContain("exit code none, outcome failed");
  });
});

describe("describeRunProblem", () => {
  it("gives the problem with its code, hint and reference, and the stderr", () => {
    const run = classifiedRun({ kind: "failed" }, { stderr: "panic: unexpected\n", exitCode: 2 });

    expect(describeRunProblem(run)).toBe(
      "[X3004] cdd gave no readable result: cdd ended with the exit code 2, and with no report " +
        "and no error document.\n\n" +
        "  Hint: Read the output of cdd in the CDD Output Channel. If cdd crashed, report it to cdd-lint.\n" +
        "  Reference: https://github.com/jonasalessi/cdd-lint-vs-code/blob/main/docs/errors.md#x3004\n" +
        "stderr of the run: panic: unexpected",
    );
  });

  it("does not repeat an error that cdd wrote on stderr with its code", () => {
    const stdout = JSON.stringify({ error: { code: "E1002", message: "a.yaml: line 2" } });
    const stderr = "cdd: [E1002] Configuration file is invalid: a.yaml: line 2\n";

    const text = describeRunProblem(classifiedRun({ kind: "config-error" }, { stdout, stderr }));

    expect(text).toBe(`stderr of the run: ${stderr.trimEnd()}`);
  });

  it("has no stderr line for a run that wrote nothing on stderr", () => {
    const run = classifiedRun({ kind: "failed" }, { stopReason: reportTooLarge.of(64) });

    expect(describeRunProblem(run)).toContain("The report is larger than 64 MiB.");
    expect(describeRunProblem(run)).not.toContain("stderr");
  });

  it.each<RunOutcome>([
    { kind: "measured", units: [], blocked: false },
    { kind: "not-applicable" },
    { kind: "not-measured", reason: "file-warnings", warnings: ["syntax error at 3:14"] },
  ])("gives nothing for the outcome %j", (outcome) => {
    const run = classifiedRun(outcome, { stderr: "warning: something\n" });

    expect(describeRunProblem(run)).toBeUndefined();
  });
});
