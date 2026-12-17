import { ActivityListeners } from "./activityListeners";
import type { AnalysisResult } from "./analysisDependencies";
import { currentRecordOf } from "./currentRecord";
import { isAnalyzable } from "./documentState";
import type { RequestQueueDependencies } from "./requestQueueDependencies";

type ActivePipeline = { abortController: AbortController; version: number };

// Runs at most one pipeline for each document. A new run aborts the active one.
export class PipelineRunner {
  readonly activity = new ActivityListeners();
  private readonly activePipelines = new Map<string, ActivePipeline>();

  constructor(private readonly dependencies: RequestQueueDependencies) {}

  start(uri: string): void {
    const state = this.dependencies.getDocumentState(uri);
    if (isAnalyzable(state)) {
      this.abort(uri);
      const pipeline = { abortController: new AbortController(), version: state.version };
      void this.run(uri, pipeline);
    }
  }

  abort(uri: string): void {
    const pipeline = this.activePipelines.get(uri);
    if (pipeline !== undefined) {
      pipeline.abortController.abort();
      this.activePipelines.delete(uri);
      this.activity.emit(uri);
    }
  }

  isActive(uri: string): boolean {
    return this.activePipelines.has(uri);
  }

  activeUris(): string[] {
    return [...this.activePipelines.keys()];
  }

  private async run(uri: string, pipeline: ActivePipeline): Promise<void> {
    this.activePipelines.set(uri, pipeline);
    this.activity.emit(uri);
    const result = await this.dependencies.runPipeline(uri, pipeline.abortController.signal);
    if (pipeline.abortController.signal.aborted) {
      return;
    }
    this.activePipelines.delete(uri);
    this.applyResult(uri, result, pipeline.version);
    this.activity.emit(uri);
  }

  private applyResult(uri: string, result: AnalysisResult, startVersion: number): void {
    const state = this.dependencies.getDocumentState(uri);
    const record = currentRecordOf(result, { state, startVersion });
    if (record !== undefined) {
      this.dependencies.applyRecord(uri, record);
    }
  }
}
