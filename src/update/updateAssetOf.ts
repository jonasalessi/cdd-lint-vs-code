import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { releaseDownloadUrl } from "@app/binary/pinnedRelease";
import {
  releaseAssetName,
  versionInAssetName,
  type ReleaseHost,
} from "@app/binary/releaseAssetName";
import { downloadAsset } from "@app/install/downloadAsset";
import type { HttpsGetFunction } from "@app/install/downloadTypes";
import type { InstallAsset } from "@app/install/selectAsset";
import { checksumOf } from "./checksumOf";

export type UpdateAssetRequest = {
  tag: string;
  host: ReleaseHost;
};

export type UpdateAssetDependencies = {
  storageDir: string;
  httpsGet: HttpsGetFunction;
};

// The archive of the release for the extension host, with its SHA-256 from the checksums file of
// the same release.
export async function updateAssetOf(
  request: UpdateAssetRequest,
  dependencies: UpdateAssetDependencies,
): Promise<InstallAsset> {
  const name = releaseAssetName(request.tag, request.host);
  if (name === undefined) {
    throw new Error(`CDD ${request.tag} has no archive for this platform.`);
  }
  const sha256 = checksumOf(await downloadChecksums(request.tag, dependencies), name);
  if (sha256 === undefined) {
    throw new Error(`The checksums file of CDD ${request.tag} has no line for ${name}.`);
  }
  return { name, sha256, url: `${releaseDownloadUrl(request.tag)}/${name}`, version: request.tag };
}

export function checksumsUrlOf(tag: string): string {
  return `${releaseDownloadUrl(tag)}/cdd_${versionInAssetName(tag)}_checksums.txt`;
}

async function downloadChecksums(tag: string, dependencies: UpdateAssetDependencies) {
  await mkdir(dependencies.storageDir, { recursive: true });
  const stagingDir = await mkdtemp(join(dependencies.storageDir, "staging-"));
  try {
    const destinationPath = join(stagingDir, "checksums.txt");
    const signal = new AbortController().signal;
    await downloadAsset(
      { url: checksumsUrlOf(tag), destinationPath, signal },
      dependencies.httpsGet,
    );
    return await readFile(destinationPath, "utf8");
  } finally {
    await rm(stagingDir, { recursive: true, force: true });
  }
}
