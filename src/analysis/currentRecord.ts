import type { AnalysisResult } from "./analysisDependencies";
import type { DocumentRecord } from "./documentRecord";
import type { DocumentState } from "./documentState";

export type ResultOrigin = { state: DocumentState; startVersion: number };

// A result is current only when the document is still open at the version the pipeline started.
export function currentRecordOf(
  result: AnalysisResult,
  origin: ResultOrigin,
): DocumentRecord | undefined {
  const isCurrent = origin.state.isOpen && origin.state.version === origin.startVersion;
  return result.kind === "record" && isCurrent ? result.record : undefined;
}
