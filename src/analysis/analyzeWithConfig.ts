import type { AnalysisDependencies, AnalysisTarget, ResolvedConfig } from "./analysisDependencies";
import { recordOfBinaryProblem } from "./binaryProblemRecord";
import type { DocumentRecord } from "./documentRecord";
import { runAndClassify } from "./runAndClassify";

// The result undefined means that the pipeline was aborted.
export async function analyzeWithConfig(
  target: AnalysisTarget,
  config: ResolvedConfig,
  dependencies: AnalysisDependencies,
): Promise<DocumentRecord | undefined> {
  const binary = await dependencies.binaryResolver.resolve();
  if (target.signal.aborted) {
    return undefined;
  }
  return binary.kind === "resolved"
    ? runAndClassify({ target, config, binaryPath: binary.binaryPath }, dependencies)
    : recordOfBinaryProblem(binary, dependencies.notify);
}
