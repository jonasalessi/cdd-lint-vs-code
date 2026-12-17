import { execFile } from "node:child_process";
import { homedir } from "node:os";
// No "node:" prefix: VS Code applies its proxy settings to the module that this name loads.
import { get as httpsGet } from "https";
import * as vscode from "vscode";
import type { BinaryResolver } from "@app/binary/BinaryResolver";
import type { UpdateFlow, UpdateMode } from "./updateTypes";

export type UpdateModules = {
  context: vscode.ExtensionContext;
  binaryResolver: BinaryResolver;
  logger: vscode.LogOutputChannel;
};

const updatesSetting = "cdd.updates";

export function createUpdateFlow({ context, binaryResolver, logger }: UpdateModules): UpdateFlow {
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
    resolveBinaryPath: async () => {
      const resolution = await binaryResolver.resolve();
      return resolution.kind === "resolved" ? resolution.binaryPath : undefined;
    },
    ask: (message, actions) => vscode.window.showInformationMessage(message, ...actions),
    onUpdated: () => binaryResolver.clearCache("installation-completed"),
    showInformation: (message) => void vscode.window.showInformationMessage(message),
    log: (message) => logger.info(message),
  };
}
