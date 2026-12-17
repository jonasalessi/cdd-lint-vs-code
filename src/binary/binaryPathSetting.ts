import * as vscode from "vscode";
import type { BinaryResolver } from "./BinaryResolver";

const binaryPathSetting = "cdd.binaryPath";

export function readBinaryPathSetting(): string {
  return vscode.workspace.getConfiguration().get<string>(binaryPathSetting, "");
}

export function clearCacheOnBinaryPathChange(binaryResolver: BinaryResolver): vscode.Disposable {
  return vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration(binaryPathSetting)) {
      binaryResolver.clearCache("setting-changed");
    }
  });
}
