import { beforeEach, describe, expect, it } from "vitest";
import type { CheckClaims } from "./checkClaim";
import { checkIntervalMs, lastCheckKey, latestKnownTag, type UpdateState } from "./updateSchedule";

describe("latestKnownTag", () => {
  let storedValues: Map<string, unknown>;
  let fetchCount: number;
  let fetchedTag: string;

  const state: UpdateState = {
    get: (key) => storedValues.get(key),
    update: (key, value) => {
      storedValues.set(key, value);
      return Promise.resolve();
    },
  };

  const claims: CheckClaims = {
    claim: () => Promise.resolve(true),
    release: () => Promise.resolve(),
  };

  function knownTagAt(time: number): Promise<string | undefined> {
    return latestKnownTag({
      state,
      claims,
      now: () => time,
      fetchTag: () => {
        fetchCount += 1;
        return Promise.resolve(fetchedTag);
      },
    });
  }

  beforeEach(() => {
    storedValues = new Map();
    fetchCount = 0;
    fetchedTag = "v0.4.1";
  });

  it("requirement 1: reads the tag at most once a day and stores it in globalState", async () => {
    expect(await knownTagAt(1_000)).toBe("v0.4.1");
    expect(storedValues.get(lastCheckKey)).toEqual({ checkedAt: 1_000, latestTag: "v0.4.1" });

    fetchedTag = "v0.4.2";
    expect(await knownTagAt(1_000 + checkIntervalMs - 1)).toBe("v0.4.1");
    expect(fetchCount).toBe(1);

    expect(await knownTagAt(1_000 + checkIntervalMs)).toBe("v0.4.2");
    expect(fetchCount).toBe(2);
    expect(storedValues.get(lastCheckKey)).toEqual({
      checkedAt: 1_000 + checkIntervalMs,
      latestTag: "v0.4.2",
    });
  });

  it.each([
    ["1 ms", 1],
    ["30 days", 30 * checkIntervalMs],
  ])(
    "requirement 1: reads the tag again when the stored date is %s in the future",
    async (_distance, aheadMs) => {
      storedValues.set(lastCheckKey, { checkedAt: 1_000 + aheadMs, latestTag: "v0.4.0" });

      expect(await knownTagAt(1_000)).toBe("v0.4.1");
      expect(fetchCount).toBe(1);
      expect(storedValues.get(lastCheckKey)).toEqual({ checkedAt: 1_000, latestTag: "v0.4.1" });

      expect(await knownTagAt(1_000 + checkIntervalMs - 1)).toBe("v0.4.1");
      expect(fetchCount).toBe(1);
    },
  );

  it("reads the tag again when the stored value has another shape", async () => {
    storedValues.set(lastCheckKey, { checkedAt: "yesterday" });

    expect(await knownTagAt(1_000)).toBe("v0.4.1");
    expect(fetchCount).toBe(1);
  });

  it("stores nothing when the request fails", async () => {
    const failingCheck = latestKnownTag({
      state,
      claims,
      now: () => 1_000,
      fetchTag: () => Promise.reject(new Error("no network")),
    });

    await expect(failingCheck).rejects.toThrow("no network");
    expect(storedValues.size).toBe(0);
  });
});
