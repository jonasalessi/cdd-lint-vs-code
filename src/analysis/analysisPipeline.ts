import { execFile } from "node:child_process";
import type { BinaryResolver } from "@app/binary/BinaryResolver";
import type { ConfigResolver } from "@app/config/ConfigResolver";
import type { AnalysisLog, AnalysisNotifications } from "./analysisDependencies";
import { analyzeDocument } from "./analyzeDocument";
import { documentLocationOf } from "./openDocuments";
import type { PipelineFunction } from "./requestQueueDependencies";
import { runCddCheck } from "./runCddCheck";

export type PipelineModules = {
  configResolver: ConfigResolver;
  binaryResolver: BinaryResolver;
  notify: AnalysisNotifications;
  log: AnalysisLog;
};

// The pipeline of one document: a document outside a workspace folder is aborted.
export function analysisPipelineOf(modules: PipelineModules): PipelineFunction {
  const dependencies = {
    ...modules,
    runCheck: (request: Parameters<typeof runCddCheck>[0]) => runCddCheck(request, execFile),
  };
  return (uri, signal) => {
    const location = documentLocationOf(uri);
    return location === undefined
      ? Promise.resolve({ kind: "aborted" })
      : analyzeDocument({ ...location, signal }, dependencies);
  };
}
