import { execFile } from "node:child_process";
import type { BinaryResolver } from "@app/binary/BinaryResolver";
import type { ConfigResolver } from "@app/config/ConfigResolver";
import type { AnalysisLog } from "./analysisDependencies";
import type { AnalysisNotifications } from "./analysisNotifications";
import { analyzeDocument } from "./analyzeDocument";
import { documentLocationOf } from "./openDocuments";
import type { PipelineFunction } from "./requestQueueDependencies";
import { runCddCheck, type CheckRequest } from "./runCddCheck";
import { RunSlots } from "./RunSlots";

// A save of many files must not start a cdd process for each of them at the same time: each run
// uses several cores, and runs that wait for a core can pass the time limit.
const concurrentRunLimit = 4;

export type PipelineModules = {
  configResolver: ConfigResolver;
  binaryResolver: BinaryResolver;
  notify: AnalysisNotifications;
  log: AnalysisLog;
};

// The pipeline of one document: a document outside a workspace folder is aborted.
export function analysisPipelineOf(modules: PipelineModules): PipelineFunction {
  const slots = new RunSlots(concurrentRunLimit);
  const dependencies = {
    ...modules,
    runCheck: (request: CheckRequest) => slots.run(() => runCddCheck(request, execFile)),
  };
  return (uri, signal) => {
    const location = documentLocationOf(uri);
    return location === undefined
      ? Promise.resolve({ kind: "aborted" })
      : analyzeDocument({ ...location, signal }, dependencies);
  };
}
