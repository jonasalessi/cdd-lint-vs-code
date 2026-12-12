import { describe, expect, it } from "vitest";
import { createHttpsGetFake } from "@app/install/httpsGetFake";
import { fetchLatestReleaseTag, latestReleaseUrl, tagOfLocation } from "./latestReleaseTag";

describe("fetchLatestReleaseTag", () => {
  it("reads the tag from the Location header and follows no redirect", async () => {
    const location = "https://github.com/jonasalessi/cdd-lint/releases/tag/v0.4.1";
    const fake = createHttpsGetFake({ [latestReleaseUrl]: { status: 302, location } });

    expect(await fetchLatestReleaseTag(fake.httpsGet)).toBe("v0.4.1");
    expect(fake.requestedUrls).toEqual([latestReleaseUrl]);
  });

  it("fails when the answer has no Location header", async () => {
    const fake = createHttpsGetFake({ [latestReleaseUrl]: { status: 404 } });

    await expect(fetchLatestReleaseTag(fake.httpsGet)).rejects.toThrow("no tag location");
  });
});

describe("tagOfLocation", () => {
  it("reads a relative location", () => {
    expect(tagOfLocation("/jonasalessi/cdd-lint/releases/tag/v0.4.1")).toBe("v0.4.1");
  });

  it.each([
    "https://evil.example/jonasalessi/cdd-lint/releases/tag/v0.4.1",
    "http://github.com/jonasalessi/cdd-lint/releases/tag/v0.4.1",
    "https://github.com/other/cdd-lint/releases/tag/v0.4.1",
    "https://github.com/jonasalessi/cdd-lint/releases",
  ])("rejects the location %s", (location) => {
    expect(() => tagOfLocation(location)).toThrow("no tag location");
  });
});
