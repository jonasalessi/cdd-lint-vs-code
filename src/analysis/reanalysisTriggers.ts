import * as vscode from "vscode";
import { watchConfigFiles } from "@app/config/configWatcher";
import { visibleDocumentUris } from "./openDocuments";
import type { SchedulerDependencies } from "./schedulerDependencies";
import { isBinaryTrigger } from "./triggerRules";

// A change of a configuration file or of the binary analyzes each visible document again.
export function reanalysisSubscriptions(dependencies: SchedulerDependencies): vscode.Disposable[] {
  return [
    watchConfigFiles((configPath) => {
      dependencies.onDidChangeConfigFile(configPath);
      dependencies.configResolver.clearCache();
      analyzeVisibleDocumentsAgain(dependencies);
    }),
    dependencies.binaryResolver.onDidClearCache((cause) => {
      if (isBinaryTrigger(cause)) {
        analyzeVisibleDocumentsAgain(dependencies);
      }
    }),
  ];
}

function analyzeVisibleDocumentsAgain({ store, queue }: SchedulerDependencies): void {
  queue.cancelAll();
  store.clear();
  for (const uri of visibleDocumentUris()) {
    queue.request(uri);
  }
}
