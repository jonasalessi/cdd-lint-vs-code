import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { pinnedAssets, pinnedReleaseUrl, pinnedVersion } from "./pinnedRelease";
import { releaseAssetName } from "./releaseAssetName";

const fetchScript = readFileSync(resolve(__dirname, "../../scripts/fetch-cdd.mjs"), "utf8");

function hostOf(hostKey: string) {
  const [platform, arch] = hostKey.split("-") as [NodeJS.Platform, string];
  return { platform, arch };
}

describe("pinnedRelease", () => {
  it("pins release v0.4.0", () => {
    expect(pinnedVersion).toBe("v0.4.0");
    expect(pinnedReleaseUrl).toBe(
      "https://github.com/jonasalessi/cdd-lint/releases/download/v0.4.0",
    );
  });

  it("has one asset for each platform and architecture pair of plan section 2.5", () => {
    expect(Object.keys(pinnedAssets)).toEqual([
      "darwin-x64",
      "darwin-arm64",
      "linux-x64",
      "linux-arm64",
      "win32-x64",
    ]);
  });

  it.each(Object.entries(pinnedAssets))(
    "names the %s asset as the release does",
    (hostKey, asset) => {
      expect(asset.name).toBe(releaseAssetName(pinnedVersion, hostOf(hostKey)));
    },
  );

  it.each(Object.entries(pinnedAssets))(
    "holds the same %s values as scripts/fetch-cdd.mjs",
    (host, asset) => {
      const scriptEntry = `"${host}": {\n    name: "${asset.name}",\n    sha256: "${asset.sha256}",\n  }`;

      expect(fetchScript).toContain(scriptEntry);
    },
  );

  it("pins the same version as scripts/fetch-cdd.mjs", () => {
    expect(fetchScript).toContain(`const version = "${pinnedVersion}";`);
  });
});
