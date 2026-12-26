import { logTextOf } from "@app/problems/problemText";
import { unexpectedFailure } from "@app/problems/runProblems";
import type { AnalysisDependencies, AnalysisResult, AnalysisTarget } from "./analysisDependencies";
import { analyzeWithConfig } from "./analyzeWithConfig";
import { recordOfConfigProblem } from "./configProblemRecord";
import { recordOfProblem, type DocumentRecord } from "./documentRecord";

export async function analyzeDocument(
  target: AnalysisTarget,
  dependencies: AnalysisDependencies,
): Promise<AnalysisResult> {
  try {
    const record = await runPipeline(target, dependencies);
    return record === undefined ? { kind: "aborted" } : { kind: "record", record };
  } catch (error) {
    const problem = unexpectedFailure.of(target.documentPath, String(error));
    dependencies.log.error(logTextOf(problem));
    return { kind: "record", record: recordOfProblem(problem) };
  }
}

// The result undefined means that the pipeline was aborted.
async function runPipeline(
  target: AnalysisTarget,
  dependencies: AnalysisDependencies,
): Promise<DocumentRecord | undefined> {
  const { documentPath, workspaceFolderPath } = target;
  const config = await dependencies.configResolver.resolve({ documentPath, workspaceFolderPath });
  if (target.signal.aborted) {
    return undefined;
  }
  return config.kind === "resolved"
    ? analyzeWithConfig(target, config, dependencies)
    : recordOfConfigProblem(config, workspaceFolderPath, dependencies.notify);
}
