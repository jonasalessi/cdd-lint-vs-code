import { describe, expect, it } from "vitest";
import { compareReleases, parseStableTag } from "./releaseVersion";

describe("parseStableTag", () => {
  it.each([
    ["v0.4.0", [0, 4, 0]],
    ["v1.20.300", [1, 20, 300]],
    ["v0.4.1+build.7", [0, 4, 1]],
  ] as const)("reads %s", (tag, numbers) => {
    expect(parseStableTag(tag)).toEqual({ tag, numbers });
  });

  it.each(["v0.4", "0.4.1", "v0.4.01", "v01.4.1", "V0.4.1", "v0.4.1 ", "latest", "v0.4.1+"])(
    "ignores %j, which is not strict SemVer 2.0",
    (tag) => {
      expect(parseStableTag(tag)).toBeUndefined();
    },
  );

  it.each(["v0.4.1-rc.1", "v0.5.0-alpha"])("ignores the pre-release %s", (tag) => {
    expect(parseStableTag(tag)).toBeUndefined();
  });
});

describe("compareReleases", () => {
  it.each([
    [[0, 4, 0], [0, 4, 1], -1],
    [[0, 4, 1], [0, 4, 0], 1],
    [[0, 10, 0], [0, 9, 9], 1],
    [[1, 0, 0], [0, 99, 99], 1],
    [[0, 4, 0], [0, 4, 0], 0],
  ] as const)("compares %j with %j", (first, second, sign) => {
    expect(Math.sign(compareReleases(first, second))).toBe(sign);
  });
});
