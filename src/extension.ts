import { execFile } from "node:child_process";
import { homedir } from "node:os";
// No "node:" prefix: VS Code applies its proxy settings to the module that this name loads.
import { get as httpsGet } from "https";
import * as vscode from "vscode";
import {
  AnalysisScheduler,
  documentLocationOf,
  documentStateOf,
} from "@app/analysis/AnalysisScheduler";
import { AnalysisStore } from "@app/analysis/AnalysisStore";
import { registerAnalyzeCurrentFileCommand } from "@app/analysis/analyzeCurrentFileCommand";
import {
  analyzeDocument,
  type AnalysisDependencies,
  type AnalysisNotifications,
} from "@app/analysis/analyzeDocument";
import type { DocumentRecord } from "@app/analysis/documentRecord";
import { RequestQueue, type PipelineFunction } from "@app/analysis/requestQueue";
import { runCddCheck } from "@app/analysis/runCddCheck";
import { BinaryResolver } from "@app/binary/BinaryResolver";
import { registerSelectBinaryCommand } from "@app/binary/selectBinaryCommand";
import { CddCodeLensProvider } from "@app/code-lens/CddCodeLensProvider";
import { registerCreateConfigCommand } from "@app/config/createConfigCommand";
import { ConfigResolver } from "@app/config/ConfigResolver";
import { CddDiagnostics } from "@app/diagnostics/CddDiagnostics";
import type { LineDetail } from "@app/icp-details/buildLineDetails";
import { DetailsVisibility } from "@app/icp-details/DetailsVisibility";
import { IcpDetailsDecorations } from "@app/icp-details/IcpDetailsDecorations";
import { IcpHoverProvider } from "@app/icp-details/IcpHoverProvider";
import { registerToggleDetailsCommand } from "@app/icp-details/toggleDetailsCommand";
import { installUi, registerInstallBinaryCommand } from "@app/install/installBinaryCommand";
import { startInstallation, type InstallFlow } from "@app/install/installFlow";
import { removeOldVersions } from "@app/install/removeOldVersions";
import { createLogger } from "@app/logging/logger";
import {
  createAnalysisNotifications,
  resetConfigNotifications,
  type NotificationUi,
} from "@app/status/analysisNotifications";
import { CddStatusItem } from "@app/status/CddStatusItem";
import { notifyNoBinary, type InstallPrompt } from "@app/status/installPrompt";
import { NotifyOnce } from "@app/status/notifyOnce";
import { checkForUpdate, type UpdateFlow, type UpdateMode } from "@app/update/updateFlow";

export type ExtensionApi = {
  getRecord: (uri: string) => DocumentRecord | undefined;
  getLineDetails: (document: vscode.TextDocument) => LineDetail[];
};

type PipelineModules = {
  configResolver: ConfigResolver;
  binaryResolver: BinaryResolver;
  notify: AnalysisNotifications;
  logger: vscode.LogOutputChannel;
};

type CommandModules = {
  logger: vscode.LogOutputChannel;
  installFlow: InstallFlow;
  binaryResolver: BinaryResolver;
  queue: RequestQueue;
};

type DetailsFeatures = {
  decorations: IcpDetailsDecorations;
  disposables: vscode.Disposable[];
};

type NotificationModules = {
  context: vscode.ExtensionContext;
  installFlow: InstallFlow;
  once: NotifyOnce;
};

const binaryPathSetting = "cdd.binaryPath";
const updatesSetting = "cdd.updates";

// The message functions are read at each call, so that an extension-host test can replace them.
const notificationUi: NotificationUi = {
  showWarning: (message, ...actions) => vscode.window.showWarningMessage(message, ...actions),
  showError: (message, ...actions) => vscode.window.showErrorMessage(message, ...actions),
  runCommand: (commandId, ...commandArguments) =>
    void vscode.commands.executeCommand(commandId, ...commandArguments),
};

export function activate(context: vscode.ExtensionContext): ExtensionApi {
  const logger = createLogger();
  const binaryResolver = createBinaryResolver(context, logger);
  const configResolver = new ConfigResolver({ log: logger });
  const store = new AnalysisStore();
  const once = new NotifyOnce();
  const details = createDetailsFeatures(store);
  const installFlow = createInstallFlow(context, binaryResolver);
  const notify = createNotifications({ context, installFlow, once });
  const queue = createRequestQueue(
    store,
    createPipeline({ configResolver, binaryResolver, notify, logger }),
  );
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
  maintainManagedBinary(context, binaryResolver, logger);
  return {
    getRecord: (uri) => store.get(uri),
    getLineDetails: (document) => details.decorations.lineDetailsOf(document),
  };
}

export function deactivate(): void {}

function registerCommands(modules: CommandModules): vscode.Disposable[] {
  const { logger, installFlow, binaryResolver, queue } = modules;
  return [
    vscode.commands.registerCommand("cdd.showOutput", () => logger.show()),
    registerSelectBinaryCommand(execFile),
    registerInstallBinaryCommand(installFlow),
    registerCreateConfigCommand(binaryResolver),
    registerAnalyzeCurrentFileCommand(queue),
  ];
}

function createDetailsFeatures(store: AnalysisStore): DetailsFeatures {
  const visibility = new DetailsVisibility();
  const decorations = new IcpDetailsDecorations({ store, visibility });
  return {
    decorations,
    disposables: [
      new CddCodeLensProvider({ store, visibility }),
      decorations,
      new IcpHoverProvider(store),
      registerToggleDetailsCommand(visibility),
    ],
  };
}

function createBinaryResolver(
  context: vscode.ExtensionContext,
  logger: vscode.LogOutputChannel,
): BinaryResolver {
  return new BinaryResolver({
    execFile,
    getBinaryPathSetting: readBinaryPathSetting,
    getPathValue: () => process.env.PATH ?? "",
    platform: process.platform,
    storageDir: context.globalStorageUri.fsPath,
    log: logger,
  });
}

function createInstallFlow(
  context: vscode.ExtensionContext,
  binaryResolver: BinaryResolver,
): InstallFlow {
  return {
    storageDir: context.globalStorageUri.fsPath,
    platform: process.platform,
    arch: process.arch,
    httpsGet,
    execFile,
    ui: installUi,
    onInstalled: () => binaryResolver.clearCache("installation-completed"),
  };
}

// The extension-host tests must not contact github.com, so they start no update check.
function maintainManagedBinary(
  context: vscode.ExtensionContext,
  binaryResolver: BinaryResolver,
  logger: vscode.LogOutputChannel,
): void {
  const storageDir = context.globalStorageUri.fsPath;
  void removeOldVersions({ storageDir, platform: process.platform, execFile });
  if (context.extensionMode !== vscode.ExtensionMode.Test) {
    void checkForUpdate(createUpdateFlow(context, binaryResolver, logger));
  }
}

function createUpdateFlow(
  context: vscode.ExtensionContext,
  binaryResolver: BinaryResolver,
  logger: vscode.LogOutputChannel,
): UpdateFlow {
  return {
    storageDir: context.globalStorageUri.fsPath,
    platform: process.platform,
    arch: process.arch,
    httpsGet,
    execFile,
    mode: vscode.workspace.getConfiguration().get<UpdateMode>(updatesSetting, "prompt"),
    homeDir: homedir(),
    state: context.globalState,
    now: Date.now,
    resolveBinaryPath: () => resolvedBinaryPath(binaryResolver),
    ask: (message, actions) => vscode.window.showInformationMessage(message, ...actions),
    onUpdated: () => binaryResolver.clearCache("installation-completed"),
    showInformation: (message) => void vscode.window.showInformationMessage(message),
    log: (message) => logger.info(message),
  };
}

async function resolvedBinaryPath(binaryResolver: BinaryResolver): Promise<string | undefined> {
  const resolution = await binaryResolver.resolve();
  return resolution.kind === "resolved" ? resolution.binaryPath : undefined;
}

function createNotifications(modules: NotificationModules): AnalysisNotifications {
  return createAnalysisNotifications({
    ui: notificationUi,
    once: modules.once,
    getBinaryPathSetting: readBinaryPathSetting,
    notifyNoBinary: () => notifyNoBinary(installPromptOf(modules)),
  });
}

function installPromptOf(modules: NotificationModules): InstallPrompt {
  const { context, installFlow, once } = modules;
  return {
    host: { platform: installFlow.platform, arch: installFlow.arch },
    showWarning: notificationUi.showWarning,
    globalState: context.globalState,
    startInstallation: () => void startInstallation(installFlow),
    selectBinary: installFlow.ui.selectBinary,
    once,
  };
}

function readBinaryPathSetting(): string {
  return vscode.workspace.getConfiguration().get<string>(binaryPathSetting, "");
}

function clearCacheOnBinaryPathChange(binaryResolver: BinaryResolver): vscode.Disposable {
  return vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration(binaryPathSetting)) {
      binaryResolver.clearCache("setting-changed");
    }
  });
}

function createPipeline(modules: PipelineModules): PipelineFunction {
  const dependencies = analysisDependenciesOf(modules);
  return (uri, signal) => {
    const location = documentLocationOf(uri);
    return location === undefined
      ? Promise.resolve({ kind: "aborted" })
      : analyzeDocument({ ...location, signal }, dependencies);
  };
}

function analysisDependenciesOf(modules: PipelineModules): AnalysisDependencies {
  return {
    configResolver: modules.configResolver,
    binaryResolver: modules.binaryResolver,
    runCheck: (request) => runCddCheck(request, execFile),
    notify: modules.notify,
    log: modules.logger,
  };
}

function createRequestQueue(store: AnalysisStore, runPipeline: PipelineFunction): RequestQueue {
  return new RequestQueue({
    setTimer: setTimeout,
    clearTimer: clearTimeout,
    runPipeline,
    getDocumentState: documentStateOf,
    applyRecord: (uri, record) => store.set(uri, record),
  });
}
