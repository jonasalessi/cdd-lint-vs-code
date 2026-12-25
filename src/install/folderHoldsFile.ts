import { realpath } from "node:fs/promises";
import { sep } from "node:path";

// Follows links on both sides, so a link to a file in the folder counts.
export async function folderHoldsFile(folder: string, file: string): Promise<boolean> {
  const [realFolder, realFile] = await Promise.all([realPathOf(folder), realPathOf(file)]);
  return realFile.startsWith(realFolder + sep);
}

function realPathOf(path: string): Promise<string> {
  return realpath(path).catch(() => path);
}
