import { mkdir, rename, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { managedBinaryPath, managedVersionDir } from "@app/binary/managedBinaryPath";
import { validateBinary, type ExecFileFunction } from "@app/binary/validateBinary";
import type { InstallDependencies } from "./installTypes";

type Target = {
  versionDir: string;
  binaryPath: string;
  execFile: ExecFileFunction;
};

// One rename makes the complete folder appear. When another window renamed its folder first,
// the rename fails and the valid binary of that window stays.
export async function activateVersionDir(
  stagedVersionDir: string,
  dependencies: InstallDependencies & { version: string },
): Promise<void> {
  const target = targetOf(dependencies);
  await mkdir(dirname(target.versionDir), { recursive: true });
  if (!(await isValidTarget(target))) {
    await rm(target.versionDir, { recursive: true, force: true });
  }
  await rename(stagedVersionDir, target.versionDir).catch(async (renameError: unknown) => {
    if (!(await isValidTarget(target))) {
      throw renameError;
    }
  });
}

function targetOf(dependencies: InstallDependencies & { version: string }): Target {
  return {
    versionDir: managedVersionDir(dependencies.storageDir, dependencies.version),
    binaryPath: managedBinaryPath(dependencies, dependencies.version),
    execFile: dependencies.execFile,
  };
}

async function isValidTarget(target: Target): Promise<boolean> {
  return (await validateBinary(target.binaryPath, target.execFile)).isValid;
}
