import type { BinaryResolution } from "@app/binary/binaryResolution";

// The path of the binary to compare with the latest release, also when its version is unsupported.
export function binaryPathOf(resolution: BinaryResolution): string | undefined {
  return "binaryPath" in resolution ? resolution.binaryPath : undefined;
}
