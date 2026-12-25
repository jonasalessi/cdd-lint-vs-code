import type { CheckClaims } from "./checkClaim";

export type UpdateState = {
  get: (key: string) => unknown;
  update: (key: string, value: unknown) => PromiseLike<void>;
};

export type UpdateSchedule = {
  state: UpdateState;
  claims: CheckClaims;
  now: () => number;
  fetchTag: () => Promise<string>;
};

type LastCheck = { checkedAt: number; latestTag: string };

export const lastCheckKey = "cdd.update.lastCheck";
export const checkIntervalMs = 24 * 60 * 60 * 1000;

// All windows together send at most one request a day. Each window has its own copy of globalState,
// which gets the changes of another window later, so windows that start together also need a claim.
// A window without the claim gets no tag: an old tag could install an older release than the one
// that the window with the claim installs.
export async function latestKnownTag(schedule: UpdateSchedule): Promise<string | undefined> {
  const lastCheck = lastCheckOf(schedule.state);
  if (lastCheck !== undefined && isRecent(lastCheck, schedule.now())) {
    return lastCheck.latestTag;
  }
  const checkedAt = schedule.now();
  const claimName = claimNameOf(checkedAt, lastCheck);
  if (!(await schedule.claims.claim(claimName))) {
    return undefined;
  }
  try {
    return await fetchAndStore(schedule, checkedAt);
  } catch (error) {
    await schedule.claims.release(claimName);
    throw error;
  }
}

// The day lets the checks continue after a window closes during its request. The date of the last
// check lets them continue on the same day after a clock that was ahead is corrected.
function claimNameOf(checkedAt: number, lastCheck: LastCheck | undefined): string {
  return `${Math.floor(checkedAt / checkIntervalMs)}-${lastCheck?.checkedAt ?? 0}`;
}

async function fetchAndStore(schedule: UpdateSchedule, checkedAt: number): Promise<string> {
  const latestTag = await schedule.fetchTag();
  await schedule.state.update(lastCheckKey, { checkedAt, latestTag } satisfies LastCheck);
  return latestTag;
}

// A date in the future comes from a clock that was ahead during the check, so it is not recent.
function isRecent(lastCheck: LastCheck, now: number): boolean {
  const ageMs = now - lastCheck.checkedAt;
  return ageMs >= 0 && ageMs < checkIntervalMs;
}

function lastCheckOf(state: UpdateState): LastCheck | undefined {
  const value = state.get(lastCheckKey);
  return isLastCheck(value) ? value : undefined;
}

function isLastCheck(value: unknown): value is LastCheck {
  const candidate = value as Partial<LastCheck> | undefined;
  return typeof candidate?.checkedAt === "number" && typeof candidate.latestTag === "string";
}
