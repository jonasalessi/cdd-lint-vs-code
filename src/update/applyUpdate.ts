import { installManagedBinary } from "@app/install/installManagedBinary";
import type { InstallDependencies, InstallOutcome } from "@app/install/installTypes";
import { logTextOf } from "@app/problems/problemText";
import { updateAssetOf } from "./updateAssetOf";

export type UpdateInstall = InstallDependencies & {
  arch: string;
  onUpdated: () => void;
  showInformation: (message: string) => void;
  log: (message: string) => void;
};

// The installation checks the SHA-256 before the extraction, and runs `cdd version` on the new
// binary before the rename that switches to it. A failure keeps the current binary.
export async function applyUpdate(tag: string, update: UpdateInstall): Promise<void> {
  const asset = await updateAssetOf({ tag, host: update }, update);
  const signal = new AbortController().signal;
  const outcome = await installManagedBinary({ asset, signal }, update);
  if (outcome.kind === "installed") {
    update.onUpdated();
    update.showInformation(`CDD ${tag} is installed.`);
  } else {
    update.log(`CDD ${tag} was not installed: ${reasonOf(outcome)}`);
  }
}

function reasonOf(outcome: InstallOutcome): string {
  return outcome.kind === "failed" ? logTextOf(outcome.problem) : outcome.kind;
}
