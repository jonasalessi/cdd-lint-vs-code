export type UpdateState = {
  get: (key: string) => unknown;
  update: (key: string, value: unknown) => PromiseLike<void>;
};

export type UpdateSchedule = {
  state: UpdateState;
  now: () => number;
  fetchTag: () => Promise<string>;
};

type LastCheck = { checkedAt: number; latestTag: string };

export const lastCheckKey = "cdd.update.lastCheck";
export const checkIntervalMs = 24 * 60 * 60 * 1000;

// globalState is shared by all windows, so all windows together send at most one request a day.
export async function latestKnownTag(schedule: UpdateSchedule): Promise<string> {
  const lastCheck = lastCheckOf(schedule.state);
  if (lastCheck !== undefined && schedule.now() - lastCheck.checkedAt < checkIntervalMs) {
    return lastCheck.latestTag;
  }
  const checkedAt = schedule.now();
  const latestTag = await schedule.fetchTag();
  await schedule.state.update(lastCheckKey, { checkedAt, latestTag } satisfies LastCheck);
  return latestTag;
}

function lastCheckOf(state: UpdateState): LastCheck | undefined {
  const value = state.get(lastCheckKey);
  return isLastCheck(value) ? value : undefined;
}

function isLastCheck(value: unknown): value is LastCheck {
  const candidate = value as Partial<LastCheck> | undefined;
  return typeof candidate?.checkedAt === "number" && typeof candidate.latestTag === "string";
}
