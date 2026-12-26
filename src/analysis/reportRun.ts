import type { AnalysisDependencies, AnalysisLog, ResolvedRun } from "./analysisDependencies";
import { describeRun, describeRunProblem, type ClassifiedRun } from "./describeRun";

const startErrorCodes = ["ENOENT", "EACCES"];

// Logs the run, and acts on a run that could not start or that found a configuration error.
export function reportRun(
  run: ClassifiedRun,
  resolved: ResolvedRun,
  dependencies: AnalysisDependencies,
): void {
  logRun(run, dependencies.log);
  if (startErrorCodes.includes(run.result.startError?.code ?? "")) {
    dependencies.binaryResolver.clearCache("run-start-failed");
  }
  if (run.outcome.kind === "config-error" && run.problem !== undefined) {
    const { config, target } = resolved;
    const notice = {
      configPath: config.configPath,
      workspaceFolderPath: target.workspaceFolderPath,
    };
    dependencies.notify.configNotValid(notice, run.problem);
  }
}

function logRun(run: ClassifiedRun, log: AnalysisLog): void {
  log.info(describeRun(run));
  const problemText = describeRunProblem(run);
  if (problemText !== undefined) {
    log.error(problemText);
  }
}
