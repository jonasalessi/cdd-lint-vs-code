import { execFile } from "node:child_process";
// No "node:" prefix: VS Code applies its proxy settings to the module that this name loads.
import { get as httpsGet } from "https";
import { installUi } from "./installBinaryCommand";
import type { InstallFlow } from "./installTypes";

export function createInstallFlow(storageDir: string, onInstalled: () => void): InstallFlow {
  return {
    storageDir,
    platform: process.platform,
    arch: process.arch,
    httpsGet,
    execFile,
    ui: installUi,
    onInstalled,
  };
}
