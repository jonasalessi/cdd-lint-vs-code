import { realpath } from "node:fs/promises";
import { join, sep } from "node:path";
import { applyUpdate } from "./applyUpdate";
import { skipVersion } from "./skippedVersion";
import type { CurrentBinary, UpdateFlow } from "./updateTypes";
import { upgradeAdviceOf } from "./upgradeAdvice";

export const updateAction = "Update";
export const skipAction = "Skip this version";

export function availableMessage(tag: string): string {
  return `CDD ${tag} is available.`;
}

// The extension updates only the managed binary. It never replaces a binary from cdd.binaryPath
// or PATH, also in the "auto" mode: for those it tells how to upgrade. A path in cdd.binaryPath is
// the choice of the user, also when it is in the folder of the managed binaries.
export function offer(tag: string, current: CurrentBinary, flow: UpdateFlow): Promise<void> {
  const isManaged =
    flow.getBinaryPathSetting() === "" &&
    current.binaryPath.startsWith(join(flow.storageDir, "bin") + sep);
  return isManaged ? offerUpdate(tag, flow) : adviseUpgrade(tag, current, flow);
}

async function offerUpdate(tag: string, flow: UpdateFlow): Promise<void> {
  const answer =
    flow.mode === "auto"
      ? updateAction
      : await flow.ask(availableMessage(tag), [updateAction, skipAction]);
  if (answer === updateAction) {
    await applyUpdate(tag, flow);
  } else if (answer === skipAction) {
    await skipVersion(tag, flow.state);
  }
}

async function adviseUpgrade(tag: string, current: CurrentBinary, flow: UpdateFlow) {
  const { binaryPath } = current;
  const realPath = await realpath(binaryPath).catch(() => binaryPath);
  const advice = upgradeAdviceOf({ binaryPath, realPath, homeDir: flow.homeDir });
  const answer = await flow.ask(`${availableMessage(tag)} ${advice}`, [skipAction]);
  if (answer === skipAction) {
    await skipVersion(tag, flow.state);
  }
}
