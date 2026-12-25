import { classifyFailure } from "./classifyFailure";
import { classifyReport } from "./classifyReport";
import { parseReport } from "./parseReport";
import type { RunResult } from "./runCddCheck";
import { parseFailure } from "./runFailure";
import type { RunOutcome } from "./runOutcome";

export function classifyRun(run: RunResult, relativePath: string): RunOutcome {
  if (run.wasKilled || run.startError !== undefined) {
    return { kind: "failed" };
  }
  const report = parseReport(run.stdout);
  return report
    ? classifyReport(report, relativePath)
    : { kind: classifyFailure(parseFailure(run.stdout)) };
}
