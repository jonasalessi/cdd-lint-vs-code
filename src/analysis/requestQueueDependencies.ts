import type { AnalysisResult } from "./analysisDependencies";
import type { DocumentRecord } from "./documentRecord";
import type { DocumentState } from "./documentState";
import type { TimerFunctions } from "./pendingTimers";

export type PipelineFunction = (uri: string, signal: AbortSignal) => Promise<AnalysisResult>;

export type RequestQueueDependencies = TimerFunctions & {
  runPipeline: PipelineFunction;
  getDocumentState: (uri: string) => DocumentState;
  applyRecord: (uri: string, record: DocumentRecord) => void;
};
