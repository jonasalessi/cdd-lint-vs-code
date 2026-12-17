import type { CddOccurrence } from "@app/analysis/report";

// The label of one line, for example "+3 ICP · 1 conditional_branch, 2 logical_operator".
export function lineLabelOf(occurrences: readonly CddOccurrence[]): string {
  const counts = new Map<string, number>();
  let points = 0;
  for (const { item, count, points: occurrencePoints } of occurrences) {
    counts.set(item, (counts.get(item) ?? 0) + count);
    points += occurrencePoints;
  }
  const itemParts = [...counts].map(([item, count]) => `${String(count)} ${item}`);
  return `+${String(points)} ICP · ${itemParts.join(", ")}`;
}
