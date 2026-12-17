import type { AnalysisDependencies, AnalysisResult, AnalysisTarget } from "./analysisDependencies";
import { analyzeWithConfig } from "./analyzeWithConfig";
import { recordOfConfigProblem } from "./configProblemRecord";
import { recordOfState, type DocumentRecord } from "./documentRecord";

export async function analyzeDocument(
  target: AnalysisTarget,
  dependencies: AnalysisDependencies,
): Promise<AnalysisResult> {
  try {
    const record = await runPipeline(target, dependencies);
    return record === undefined ? { kind: "aborted" } : { kind: "record", record };
  } catch (error) {
    dependencies.log.error(`The analysis of ${target.documentPath} failed: ${String(error)}`);
    return { kind: "record", record: recordOfState("error") };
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
