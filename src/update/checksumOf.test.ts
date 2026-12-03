import { describe, expect, it } from "vitest";
import { checksumOf } from "./checksumOf";

const darwinSha256 = "87deb86562e1283d17306b283f396cfe5701347e9b6e1296cddd8b469c66ef48";
const linuxSha256 = "070e5c0b943a6198d3d900e0771066b7802b28d47b7cc179d0a407e69598b14c";

// The first two lines of cdd_0.4.0_checksums.txt, with Windows line ends on the first one.
const checksumsFile = [
  `${darwinSha256}  cdd_0.4.0_darwin_amd64.tar.gz\r`,
  `${linuxSha256} *cdd_0.4.0_linux_amd64.tar.gz`,
  "",
].join("\n");

describe("checksumOf", () => {
  it.each([
    ["cdd_0.4.0_darwin_amd64.tar.gz", darwinSha256],
    ["cdd_0.4.0_linux_amd64.tar.gz", linuxSha256],
  ])("finds the SHA-256 of %s", (assetName, sha256) => {
    expect(checksumOf(checksumsFile, assetName)).toBe(sha256);
  });

  it.each(["cdd_0.4.0_windows_amd64.zip", "cdd_0.4.0_darwin_amd64", ""])(
    "gives undefined for %j, which has no line",
    (assetName) => {
      expect(checksumOf(checksumsFile, assetName)).toBeUndefined();
    },
  );

  it("ignores a line with a SHA-256 that is not 64 hexadecimal characters", () => {
    expect(checksumOf("abc  cdd_0.4.0_linux_amd64.tar.gz", "cdd_0.4.0_linux_amd64.tar.gz")).toBe(
      undefined,
    );
  });
});
