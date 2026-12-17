import { classifyErrorLine } from "./classifyErrorLine";
import { classifyReport } from "./classifyReport";
import { parseReport } from "./parseReport";
import type { RunResult } from "./runCddCheck";
import type { RunOutcome } from "./runOutcome";

export function classifyRun(run: RunResult, relativePath: string): RunOutcome {
  if (run.wasKilled || run.startError !== undefined) {
    return { kind: "failed" };
  }
  const report = parseReport(run.stdout);
  return report ? classifyReport(report, relativePath) : { kind: classifyErrorLine(run.stderr) };
}
