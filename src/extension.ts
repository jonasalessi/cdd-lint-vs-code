import type * as vscode from "vscode";
import { analysisPipelineOf } from "@app/analysis/analysisPipeline";
import { AnalysisScheduler } from "@app/analysis/AnalysisScheduler";
import { AnalysisStore } from "@app/analysis/AnalysisStore";
import { createRequestQueue } from "@app/analysis/createRequestQueue";
import type { DocumentRecord } from "@app/analysis/documentRecord";
import { clearCacheOnBinaryPathChange } from "@app/binary/binaryPathSetting";
import { createBinaryResolver } from "@app/binary/createBinaryResolver";
import { ConfigResolver } from "@app/config/ConfigResolver";
import { CddDiagnostics } from "@app/diagnostics/CddDiagnostics";
import type { LineDetail } from "@app/icp-details/buildLineDetails";
import { createDetailsFeatures } from "@app/icp-details/createDetailsFeatures";
import { createInstallFlow } from "@app/install/createInstallFlow";
import { createLogger } from "@app/logging/logger";
import { registerCommands } from "@app/registerCommands";
import { resetConfigNotifications } from "@app/status/analysisNotifications";
import { CddStatusItem } from "@app/status/CddStatusItem";
import { createNotifications } from "@app/status/createNotifications";
import { NotifyOnce } from "@app/status/notifyOnce";
import { maintainManagedBinary } from "@app/update/maintainManagedBinary";

export type ExtensionApi = {
  getRecord: (uri: string) => DocumentRecord | undefined;
  getLineDetails: (document: vscode.TextDocument) => LineDetail[];
};

export function activate(context: vscode.ExtensionContext): ExtensionApi {
  const logger = createLogger();
  const storageDir = context.globalStorageUri.fsPath;
  const binaryResolver = createBinaryResolver(storageDir, logger);
  const configResolver = new ConfigResolver({ log: logger });
  const store = new AnalysisStore();
  const once = new NotifyOnce();
  const details = createDetailsFeatures(store);
  const installFlow = createInstallFlow(storageDir, () =>
    binaryResolver.clearCache("installation-completed"),
  );
  const notify = createNotifications({ globalState: context.globalState, installFlow, once });
  const pipeline = analysisPipelineOf({ configResolver, binaryResolver, notify, log: logger });
  const queue = createRequestQueue(store, pipeline);
  const onDidChangeConfigFile = (configPath: string) => resetConfigNotifications(once, configPath);
  context.subscriptions.push(
    logger,
    ...registerCommands({ logger, installFlow, binaryResolver, queue }),
    clearCacheOnBinaryPathChange(binaryResolver),
    queue,
    new AnalysisScheduler({ store, queue, configResolver, binaryResolver, onDidChangeConfigFile }),
    new CddDiagnostics(store),
    ...details.disposables,
    new CddStatusItem({ store, queue }),
  );
  maintainManagedBinary({ context, binaryResolver, logger });
  return {
    getRecord: (uri) => store.get(uri),
    getLineDetails: (document) => details.decorations.lineDetailsOf(document),
  };
}

export function deactivate(): void {}
