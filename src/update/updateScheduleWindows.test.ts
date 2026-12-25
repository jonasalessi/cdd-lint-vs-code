import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkClaimsIn } from "./checkClaim";
import { checkIntervalMs, lastCheckKey, latestKnownTag } from "./updateSchedule";

type StoredValues = Map<string, unknown>;

const requestTimeMs = 270;
const startTime = 20_000 * checkIntervalMs + 1_000;

// A window reads its own copy of globalState, so it does not see what another window stores after
// the start. All windows share the storage folder.
describe("latestKnownTag in several windows", () => {
  let storageDir: string;
  let requestCount: number;

  beforeEach(async () => {
    storageDir = await mkdtemp(join(tmpdir(), "cdd-schedule-"));
    requestCount = 0;
  });

  afterEach(() => rm(storageDir, { recursive: true, force: true }));

  function tagInWindow(
    storedValues: StoredValues,
    now: number,
    fetchTag = () => Promise.resolve("v0.6.0"),
  ): Promise<string | undefined> {
    return latestKnownTag({
      state: {
        get: (key) => storedValues.get(key),
        update: (key, value) => Promise.resolve(void storedValues.set(key, value)),
      },
      claims: checkClaimsIn(storageDir),
      now: () => now,
      fetchTag: () => {
        requestCount += 1;
        return fetchTag();
      },
    });
  }

  it.each([0, 100, 400])(
    "requirement 1: three windows that start %i ms apart send one request",
    async (gapMs) => {
      const startWindow = async (index: number) => {
        await wait(index * gapMs);
        return tagInWindow(new Map(), startTime + index * gapMs, () =>
          wait(requestTimeMs, "v0.6.0"),
        );
      };

      const tags = await Promise.all([0, 1, 2].map(startWindow));

      expect(requestCount).toBe(1);
      expect(tags.filter((tag) => tag !== undefined)).toEqual(["v0.6.0"]);
    },
  );

  it("requirement 1: a window without the claim gives no tag, also when it knows an old one", async () => {
    const lastCheck = { checkedAt: startTime - checkIntervalMs, latestTag: "v0.5.0" };
    await tagInWindow(new Map([[lastCheckKey, lastCheck]]), startTime);

    expect(await tagInWindow(new Map([[lastCheckKey, lastCheck]]), startTime)).toBeUndefined();
    expect(requestCount).toBe(1);
  });

  it("requirement 1: sends the next request 24 hours later", async () => {
    const storedValues: StoredValues = new Map();
    await tagInWindow(storedValues, startTime);

    expect(await tagInWindow(storedValues, startTime + checkIntervalMs)).toBe("v0.6.0");
    expect(requestCount).toBe(2);
  });

  it("requirement 1: sends the next request 24 hours after a window closed during its request", async () => {
    await new Promise<void>((resolve) => {
      const requestWithNoAnswer = () => {
        resolve();
        return new Promise<string>(() => undefined);
      };
      void tagInWindow(new Map(), startTime, requestWithNoAnswer);
    });
    expect(await tagInWindow(new Map(), startTime)).toBeUndefined();

    expect(await tagInWindow(new Map(), startTime + checkIntervalMs)).toBe("v0.6.0");
  });

  it.each([
    ["1 hour", checkIntervalMs / 24],
    ["30 days", 30 * checkIntervalMs],
  ])(
    "requirement 1: sends a request after a clock that was %s ahead is corrected",
    async (_distance, aheadMs) => {
      const storedValues: StoredValues = new Map();
      await tagInWindow(storedValues, startTime + aheadMs);

      expect(await tagInWindow(storedValues, startTime)).toBe("v0.6.0");
      expect(requestCount).toBe(2);
    },
  );

  it("sends a request again after a failed request", async () => {
    const noNetwork = () => Promise.reject(new Error("no network"));
    await expect(tagInWindow(new Map(), startTime, noNetwork)).rejects.toThrow("no network");

    expect(await tagInWindow(new Map(), startTime)).toBe("v0.6.0");
    expect(requestCount).toBe(2);
  });
});
