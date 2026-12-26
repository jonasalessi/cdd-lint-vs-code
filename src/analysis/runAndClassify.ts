import type { AnalysisDependencies, ResolvedRun } from "./analysisDependencies";
import { classifyRun } from "./classifyRun";
import { recordOfState, type DocumentRecord } from "./documentRecord";
import { hasNoComma } from "./hasNoComma";
import { problemOfRun } from "./problemOfRun";
import { relativePosixPath } from "./relativePosixPath";
import { recordOfRun } from "./recordOfRun";
import { reportRun } from "./reportRun";
import type { CheckRequest } from "./runCddCheck";

// The result undefined means that the run was aborted.
export async function runAndClassify(
  resolved: ResolvedRun,
  dependencies: AnalysisDependencies,
): Promise<DocumentRecord | undefined> {
  const request = checkRequestOf(resolved);
  // A folder name can hold a comma, which the document check of the file name does not see.
  return hasNoComma(request.relativePath)
    ? checkAndReport(request, resolved, dependencies)
    : recordOfState("unsupported-path");
}

async function checkAndReport(
  request: CheckRequest,
  resolved: ResolvedRun,
  dependencies: AnalysisDependencies,
): Promise<DocumentRecord | undefined> {
  const run = await dependencies.runCheck(request);
  if (run.kind === "aborted") {
    return undefined;
  }
  const outcome = classifyRun(run.result, request.relativePath);
  const finishedRun = { request, result: run.result, outcome };
  const classifiedRun = { ...finishedRun, problem: problemOfRun(finishedRun) };
  reportRun(classifiedRun, resolved, dependencies);
  return recordOfRun(classifiedRun, resolved.binary, dependencies);
}

function checkRequestOf(resolved: ResolvedRun): CheckRequest {
  const { target, config, binary } = resolved;
  const relativePath = relativePosixPath(config.configDir, target.documentPath);
  const { binaryPath } = binary;
  return { binaryPath, configDir: config.configDir, relativePath, signal: target.signal };
}
