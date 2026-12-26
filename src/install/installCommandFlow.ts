import { newestValidManagedBinary } from "@app/binary/managedVersions";
import { startInstallation } from "./installFlow";
import { alreadyInstalledMessage, approvalQuestion, installAction } from "./installMessages";
import type { InstallFlow } from "./installTypes";
import { noAssetProblem, selectAsset } from "./selectAsset";

// The command cdd.installBinary: it asks for approval in a modal dialog. An update can be newer
// than the pinned version, so any valid managed binary counts as installed.
export async function runInstallCommand(flow: InstallFlow): Promise<void> {
  if (selectAsset(flow, flow.assets) === undefined) {
    flow.ui.showProblem(noAssetProblem(flow));
    return;
  }
  const managed = await newestValidManagedBinary(flow);
  if (managed !== undefined) {
    flow.ui.showInformation(alreadyInstalledMessage(managed.version.tag));
    return;
  }
  const answer = await flow.ui.askInModalDialog(approvalQuestion, installAction);
  if (answer === installAction) {
    await startInstallation(flow);
  }
}
