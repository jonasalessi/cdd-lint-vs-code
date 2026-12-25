import { lstat } from "node:fs/promises";

// False for a link to a folder and for a Windows junction, because their content is somewhere else.
export async function isRealFolder(path: string): Promise<boolean> {
  return lstat(path).then(
    (stats) => stats.isDirectory(),
    () => false,
  );
}
