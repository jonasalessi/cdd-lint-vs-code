import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { installProblemOf } from "@app/problems/installProblemOf";
import { activateVersionDir } from "./binaryActivation";
import { stageVersionDir } from "./binaryStaging";
import type { InstallDependencies, InstallOutcome, InstallRequest } from "./installTypes";

// Steps 1 to 6 of plan section 3.8. Nothing in <storageDir>/bin changes before step 6.
export async function installManagedBinary(
  request: InstallRequest,
  dependencies: InstallDependencies,
): Promise<InstallOutcome> {
  try {
    await installThroughStaging(request, dependencies);
    return { kind: "installed" };
  } catch (error) {
    return request.signal.aborted
      ? { kind: "cancelled" }
      : { kind: "failed", problem: installProblemOf(error) };
  }
}

async function installThroughStaging(
  request: InstallRequest,
  dependencies: InstallDependencies,
): Promise<void> {
  await mkdir(dependencies.storageDir, { recursive: true });
  const stagingDir = await mkdtemp(join(dependencies.storageDir, "staging-"));
  try {
    const stagedVersionDir = await stageVersionDir(request, { ...dependencies, stagingDir });
    request.signal.throwIfAborted();
    await activateVersionDir(stagedVersionDir, { ...dependencies, version: request.asset.version });
  } finally {
    await rm(stagingDir, { recursive: true, force: true }).catch(() => undefined);
  }
}
