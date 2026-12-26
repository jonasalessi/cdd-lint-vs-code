import {
  pinnedAssets,
  pinnedReleaseUrl,
  pinnedVersion,
  type PinnedAsset,
} from "@app/binary/pinnedRelease";
import { noPrebuiltBinary } from "@app/problems/binaryProblems";
import type { Problem } from "@app/problems/problem";

export type InstallHost = {
  platform: NodeJS.Platform;
  arch: string;
};

export type AssetTable = Readonly<Record<string, PinnedAsset>>;

// `version` is the tag of the release, and the name of its folder in <storageDir>/bin.
export type InstallAsset = PinnedAsset & { url: string; version: string };

export function selectAsset(
  host: InstallHost,
  assets: AssetTable = pinnedAssets,
): InstallAsset | undefined {
  const asset = assets[hostKeyOf(host)];
  return asset && { ...asset, url: `${pinnedReleaseUrl}/${asset.name}`, version: pinnedVersion };
}

export function noAssetProblem(host: InstallHost): Problem {
  return noPrebuiltBinary.of(hostKeyOf(host));
}

function hostKeyOf(host: InstallHost): string {
  return `${host.platform}-${host.arch}`;
}
