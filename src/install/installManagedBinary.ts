import { mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  binaryFileName,
  managedBinaryPath,
  managedVersionDir,
} from "@app/binary/managedBinaryPath";
import { validateBinary, type ExecFileFunction } from "@app/binary/validateBinary";
import { downloadAsset, type DownloadProgress, type HttpsGetFunction } from "./downloadAsset";
import { extractBinary } from "./extractBinary";
import type { InstallAsset } from "./selectAsset";
import { verifyChecksum } from "./verifyChecksum";

export type InstallDependencies = {
  storageDir: string;
  platform: NodeJS.Platform;
  httpsGet: HttpsGetFunction;
  execFile: ExecFileFunction;
};

export type InstallRequest = {
  asset: InstallAsset;
  signal: AbortSignal;
  onProgress?: (progress: DownloadProgress) => void;
};

export type InstallOutcome =
  { kind: "installed" } | { kind: "cancelled" } | { kind: "failed"; reason: string };

type Staging = InstallDependencies & { stagingDir: string };

type Target = {
  versionDir: string;
  binaryPath: string;
  execFile: ExecFileFunction;
};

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
      : { kind: "failed", reason: reasonOf(error) };
  }
}

async function installThroughStaging(
  request: InstallRequest,
  dependencies: InstallDependencies,
): Promise<void> {
  const stagingDir = await createStagingDir(dependencies.storageDir);
  try {
    const stagedVersionDir = await stageVersionDir(request, { ...dependencies, stagingDir });
    request.signal.throwIfAborted();
    await activate(stagedVersionDir, targetOf(request.asset, dependencies));
  } finally {
    await removeIgnoringErrors(stagingDir);
  }
}

async function createStagingDir(storageDir: string): Promise<string> {
  await mkdir(storageDir, { recursive: true });
  return mkdtemp(join(storageDir, "staging-"));
}

// The staged folder has the name and the content of the final bin/<version> folder.
async function stageVersionDir(request: InstallRequest, staging: Staging): Promise<string> {
  const archivePath = await downloadVerifiedArchive(request, staging);
  request.signal.throwIfAborted();
  const versionDir = join(staging.stagingDir, request.asset.version);
  await mkdir(versionDir);
  const stagedBinaryPath = join(versionDir, binaryFileName(staging.platform));
  await extractBinary({ archivePath, outputPath: stagedBinaryPath, platform: staging.platform });
  request.signal.throwIfAborted();
  await assertValidBinary(stagedBinaryPath, staging.execFile);
  return versionDir;
}

async function downloadVerifiedArchive(request: InstallRequest, staging: Staging): Promise<string> {
  const { asset, signal, onProgress } = request;
  const archivePath = join(staging.stagingDir, archiveFileNameOf(asset));
  await downloadAsset(
    { url: asset.url, destinationPath: archivePath, signal, onProgress },
    staging.httpsGet,
  );
  await assertChecksum(archivePath, asset);
  return archivePath;
}

function archiveFileNameOf(asset: InstallAsset): string {
  return asset.name.endsWith(".zip") ? "archive.zip" : "archive.tar.gz";
}

async function assertChecksum(archivePath: string, asset: InstallAsset): Promise<void> {
  const isExpected = await verifyChecksum(archivePath, asset.sha256);
  if (!isExpected) {
    throw new Error(`The SHA-256 of ${asset.name} is not equal to the expected value.`);
  }
}

async function assertValidBinary(binaryPath: string, execFile: ExecFileFunction): Promise<void> {
  const validation = await validateBinary(binaryPath, execFile);
  if (!validation.isValid) {
    throw new Error(`The downloaded binary is not valid: ${validation.failureClass}.`);
  }
}

function targetOf(asset: InstallAsset, dependencies: InstallDependencies): Target {
  return {
    versionDir: managedVersionDir(dependencies.storageDir, asset.version),
    binaryPath: managedBinaryPath(dependencies, asset.version),
    execFile: dependencies.execFile,
  };
}

// One rename makes the complete folder appear. When another window renamed its folder first,
// the rename fails and the valid binary of that window stays.
async function activate(stagedVersionDir: string, target: Target): Promise<void> {
  await mkdir(dirname(target.versionDir), { recursive: true });
  await removeInvalidTarget(target);
  await rename(stagedVersionDir, target.versionDir).catch((error: unknown) =>
    keepValidTarget(error, target),
  );
}

async function removeInvalidTarget(target: Target): Promise<void> {
  const validation = await validateBinary(target.binaryPath, target.execFile);
  if (!validation.isValid) {
    await rm(target.versionDir, { recursive: true, force: true });
  }
}

async function keepValidTarget(renameError: unknown, target: Target): Promise<void> {
  const validation = await validateBinary(target.binaryPath, target.execFile);
  if (!validation.isValid) {
    throw renameError;
  }
}

async function removeIgnoringErrors(path: string): Promise<void> {
  await rm(path, { recursive: true, force: true }).catch(() => undefined);
}

function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
