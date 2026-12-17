import { execFile } from "node:child_process";
import * as vscode from "vscode";
import { removeOldVersions } from "@app/install/removeOldVersions";
import { createUpdateFlow, type UpdateModules } from "./createUpdateFlow";
import { checkForUpdate } from "./updateFlow";

// The extension-host tests must not contact github.com, so they start no update check.
export function maintainManagedBinary(modules: UpdateModules): void {
  const storageDir = modules.context.globalStorageUri.fsPath;
  void removeOldVersions({ storageDir, platform: process.platform, execFile });
  if (modules.context.extensionMode !== vscode.ExtensionMode.Test) {
    void checkForUpdate(createUpdateFlow(modules));
  }
}
