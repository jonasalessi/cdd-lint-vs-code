import { readdir, rename, rm, rmdir } from "node:fs/promises";
import { join } from "node:path";
import { validateBinary, type ExecFileFunction } from "@app/binary/validateBinary";
import { isRealFolder } from "./isRealFolder";

export type BinaryReplacement = {
  stagedPath: string;
  targetPath: string;
  execFile: ExecFileFunction;
};

// A valid target is the binary of another window, and it stays. An invalid file is replaced by one
// rename, so the path is never empty. On Windows the rename can fail while the binary of another
// window runs, so the target is validated again before the error counts.
export async function replaceInvalidBinary(replacement: BinaryReplacement): Promise<void> {
  if (await isValidTarget(replacement)) {
    return;
  }
  await removeFolderAt(replacement.targetPath);
  await rename(replacement.stagedPath, replacement.targetPath).catch(
    async (renameError: unknown) => {
      if (!(await isValidTarget(replacement))) {
        throw renameError;
      }
    },
  );
}

// Never removes a file at the path itself, because another window can have put its binary there.
// A link to a folder also stays: the rename replaces the link, and the linked folder is not ours.
// An error is ignored here: a folder that stays makes the rename fail, and that error is reported.
async function removeFolderAt(path: string): Promise<void> {
  if (!(await isRealFolder(path))) {
    return;
  }
  const names = await readdir(path).catch(() => []);
  for (const name of names) {
    await rm(join(path, name), { recursive: true, force: true }).catch(() => undefined);
  }
  await rmdir(path).catch(() => undefined);
}

async function isValidTarget({ targetPath, execFile }: BinaryReplacement): Promise<boolean> {
  return (await validateBinary(targetPath, execFile)).isValid;
}
