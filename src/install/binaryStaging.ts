import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { binaryFileName } from "@app/binary/managedBinaryPath";
import { validateBinary } from "@app/binary/validateBinary";
import { checksumNotEqual, downloadedBinaryNotValid } from "@app/problems/installProblems";
import { downloadAsset } from "./downloadAsset";
import { extractBinary } from "./extractBinary";
import type { InstallDependencies, InstallRequest } from "./installTypes";
import { verifyChecksum } from "./verifyChecksum";

export type Staging = InstallDependencies & { stagingDir: string };

// Downloads the archive, checks its SHA-256, and extracts and validates the binary. The staged
// folder has the name and the content of the final bin/<version> folder. Gives its path.
export async function stageVersionDir(request: InstallRequest, staging: Staging): Promise<string> {
  const { asset, signal, onProgress } = request;
  const archiveName = asset.name.endsWith(".zip") ? "archive.zip" : "archive.tar.gz";
  const archivePath = join(staging.stagingDir, archiveName);
  const download = { url: asset.url, destinationPath: archivePath, signal, onProgress };
  await downloadAsset(download, staging.httpsGet);
  if (!(await verifyChecksum(archivePath, asset.sha256))) {
    throw checksumNotEqual.error(asset.name);
  }
  signal.throwIfAborted();
  const versionDir = join(staging.stagingDir, asset.version);
  await mkdir(versionDir);
  const stagedBinaryPath = join(versionDir, binaryFileName(staging.platform));
  await extractBinary({ archivePath, outputPath: stagedBinaryPath, platform: staging.platform });
  signal.throwIfAborted();
  const validation = await validateBinary(stagedBinaryPath, staging.execFile);
  if (!validation.isValid) {
    throw downloadedBinaryNotValid.error(validation.failureClass);
  }
  return versionDir;
}
