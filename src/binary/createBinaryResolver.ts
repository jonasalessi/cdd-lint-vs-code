import { execFile } from "node:child_process";
import type { BinaryLog } from "./binaryLog";
import { readBinaryPathSetting } from "./binaryPathSetting";
import { BinaryResolver } from "./BinaryResolver";

export function createBinaryResolver(storageDir: string, log: BinaryLog): BinaryResolver {
  return new BinaryResolver({
    execFile,
    getBinaryPathSetting: readBinaryPathSetting,
    getPathValue: () => process.env.PATH ?? "",
    platform: process.platform,
    storageDir,
    log,
  });
}
