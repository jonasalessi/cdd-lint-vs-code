import { execFile } from "node:child_process";
import * as vscode from "vscode";
import { registerAnalyzeCurrentFileCommand } from "@app/analysis/analyzeCurrentFileCommand";
import type { RequestQueue } from "@app/analysis/requestQueue";
import type { BinaryResolver } from "@app/binary/BinaryResolver";
import { registerSelectBinaryCommand } from "@app/binary/selectBinaryCommand";
import { registerCreateConfigCommand } from "@app/config/createConfigCommand";
import { registerInstallBinaryCommand } from "@app/install/installBinaryCommand";
import type { InstallFlow } from "@app/install/installTypes";

export type CommandModules = {
  logger: vscode.LogOutputChannel;
  installFlow: InstallFlow;
  binaryResolver: BinaryResolver;
  queue: RequestQueue;
};

export function registerCommands(modules: CommandModules): vscode.Disposable[] {
  const { logger, installFlow, binaryResolver, queue } = modules;
  return [
    vscode.commands.registerCommand("cdd.showOutput", () => logger.show()),
    registerSelectBinaryCommand(execFile),
    registerInstallBinaryCommand(installFlow),
    registerCreateConfigCommand(binaryResolver),
    registerAnalyzeCurrentFileCommand(queue),
  ];
}
