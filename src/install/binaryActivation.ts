import { mkdir, rename, stat, unlink } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { managedBinaryPath, managedVersionDir } from "@app/binary/managedBinaryPath";
import { replaceInvalidBinary } from "./binaryReplacement";
import type { InstallDependencies } from "./installTypes";

// One rename makes the complete folder appear. It fails when the version folder is there already.
// That folder is never removed, because another window can have completed it a moment ago. Without
// a version folder the rename failed for another reason, such as a missing permission.
export async function activateVersionDir(
  stagedVersionDir: string,
  dependencies: InstallDependencies & { version: string },
): Promise<void> {
  const versionDir = managedVersionDir(dependencies.storageDir, dependencies.version);
  await mkdir(dirname(versionDir), { recursive: true });
  await removeFileAt(versionDir);
  await rename(stagedVersionDir, versionDir).catch(async (renameError: unknown) => {
    if (!(await exists(versionDir))) {
      throw renameError;
    }
    const targetPath = managedBinaryPath(dependencies, dependencies.version);
    const stagedPath = join(stagedVersionDir, basename(targetPath));
    await replaceInvalidBinary({ stagedPath, targetPath, execFile: dependencies.execFile });
  });
}

function exists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    () => false,
  );
}

// `unlink` never removes a folder. `rm` can, also without `recursive`: it checks the path first, and
// deletes the folder that another window puts there after the check. An error is ignored here: a
// file that stays makes the activation fail, and that error is reported.
async function removeFileAt(path: string): Promise<void> {
  await unlink(path).catch(() => undefined);
}
