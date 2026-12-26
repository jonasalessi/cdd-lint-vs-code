import { installManagedBinary } from "./installManagedBinary";
import { progressTitle } from "./installMessages";
import { reportOutcome } from "./installRecovery";
import type { InstallFlow } from "./installTypes";
import { noAssetProblem, selectAsset } from "./selectAsset";

// Starts the steps with no dialog. Call it only after the user approved the installation.
export async function startInstallation(flow: InstallFlow): Promise<void> {
  const asset = selectAsset(flow, flow.assets);
  if (asset === undefined) {
    flow.ui.showProblem(noAssetProblem(flow));
    return;
  }
  const outcome = await flow.ui.runWithProgress(progressTitle, ({ signal, report }) =>
    installManagedBinary({ asset, signal, onProgress: report }, flow),
  );
  await reportOutcome(outcome, flow, () => startInstallation(flow));
}
