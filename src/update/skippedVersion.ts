import type { UpdateState } from "./updateSchedule";

export const skippedTagKey = "cdd.update.skippedTag";

export function skippedTagOf(state: UpdateState): string | undefined {
  const skippedTag = state.get(skippedTagKey);
  return typeof skippedTag === "string" ? skippedTag : undefined;
}

export async function skipVersion(tag: string, state: UpdateState): Promise<void> {
  await state.update(skippedTagKey, tag);
}
