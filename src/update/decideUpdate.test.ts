import { describe, expect, it } from "vitest";
import { decideUpdate, type UpdateFacts } from "./decideUpdate";

function offeredTag(facts: Partial<UpdateFacts>): string | undefined {
  return decideUpdate({
    latestTag: "v0.5.1",
    currentToken: "v0.5.0",
    skippedTag: undefined,
    ...facts,
  })?.tag;
}

describe("decideUpdate", () => {
  it("offers a later release in the supported range", () => {
    expect(offeredTag({})).toBe("v0.5.1");
  });

  it.each(["v0.5", "0.5.1", "v0.5.01", "v0.5.1-rc.1", "latest", ""])(
    "requirement 2: ignores the tag %j, which is not strict SemVer 2.0 or is a pre-release",
    (latestTag) => {
      expect(offeredTag({ latestTag })).toBeUndefined();
    },
  );

  it.each([
    ["v0.6.0", "v0.6.0"],
    ["v0.7.0", undefined],
    ["v1.0.0", undefined],
    ["v0.5.9", "v0.5.9"],
  ])("requirement 3: for the latest release %s offers %s", (latestTag, offered) => {
    expect(offeredTag({ latestTag })).toBe(offered);
  });

  it("offers nothing when the release is below the supported range", () => {
    expect(offeredTag({ latestTag: "v0.4.9", currentToken: "v0.4.0" })).toBeUndefined();
  });

  it.each(["v0.5.1", "v0.5.2"])("offers nothing when the binary in use is %s", (currentToken) => {
    expect(offeredTag({ currentToken })).toBeUndefined();
  });

  it.each(["dev", "v0.5.0-dev.3+gabc1234"])(
    "offers nothing for the development build %s",
    (currentToken) => {
      expect(offeredTag({ currentToken })).toBeUndefined();
    },
  );

  it("requirement 4: a skipped version stops the offer until a later version is out", () => {
    expect(offeredTag({ skippedTag: "v0.5.1" })).toBeUndefined();
    expect(offeredTag({ skippedTag: "v0.5.1", latestTag: "v0.5.2" })).toBe("v0.5.2");
  });
});
