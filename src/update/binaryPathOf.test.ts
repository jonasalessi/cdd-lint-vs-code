import { describe, expect, it } from "vitest";
import type { BinaryResolution } from "@app/binary/binaryResolution";
import { binaryPathOf } from "./binaryPathOf";

const binaryPath = "/opt/bin/cdd";

describe("binaryPathOf", () => {
  it.each<BinaryResolution>([
    { kind: "resolved", binaryPath },
    { kind: "outdated-binary", binaryPath, versionToken: "v0.6.0", isConfigured: false },
  ])("gives the path for $kind", (resolution) => {
    expect(binaryPathOf(resolution)).toBe(binaryPath);
  });

  it.each<BinaryResolution>([
    { kind: "invalid-binary", failureClass: "not-cdd" },
    { kind: "no-binary" },
  ])("gives nothing for $kind", (resolution) => {
    expect(binaryPathOf(resolution)).toBeUndefined();
  });
});
