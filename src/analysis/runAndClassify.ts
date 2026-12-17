import type { AnalysisDependencies, ResolvedRun } from "./analysisDependencies";
import { classifyRun } from "./classifyRun";
import { recordOfOutcome, type DocumentRecord } from "./documentRecord";
import { relativePosixPath } from "./relativePosixPath";
import { reportRun } from "./reportRun";
import type { CheckRequest } from "./runCddCheck";

// The result undefined means that the run was aborted.
export async function runAndClassify(
  resolved: ResolvedRun,
  dependencies: AnalysisDependencies,
): Promise<DocumentRecord | undefined> {
  const request = checkRequestOf(resolved);
  const run = await dependencies.runCheck(request);
  if (run.kind === "aborted") {
    return undefined;
  }
  const outcome = classifyRun(run.result, request.relativePath);
  reportRun({ request, result: run.result, outcome }, resolved, dependencies);
  return recordOfOutcome(outcome);
}

function checkRequestOf(resolved: ResolvedRun): CheckRequest {
  const { target, config, binaryPath } = resolved;
  const relativePath = relativePosixPath(config.configDir, target.documentPath);
  return { binaryPath, configDir: config.configDir, relativePath, signal: target.signal };
}
