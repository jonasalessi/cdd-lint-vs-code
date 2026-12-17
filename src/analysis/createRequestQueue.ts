import type { AnalysisStore } from "./AnalysisStore";
import { documentStateOf } from "./openDocuments";
import { RequestQueue } from "./requestQueue";
import type { PipelineFunction } from "./requestQueueDependencies";

export function createRequestQueue(
  store: AnalysisStore,
  runPipeline: PipelineFunction,
): RequestQueue {
  return new RequestQueue({
    setTimer: setTimeout,
    clearTimer: clearTimeout,
    runPipeline,
    getDocumentState: documentStateOf,
    applyRecord: (uri, record) => store.set(uri, record),
  });
}
