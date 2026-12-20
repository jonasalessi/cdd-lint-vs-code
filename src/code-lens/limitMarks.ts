import { excessOf } from "@app/analysis/excessOf";
import type { CddUnit } from "@app/analysis/report";

// VS Code draws `$(warning)` in a label as its warning icon.
const warningIcon = "$(warning)";

// "4 / 10", followed by the reason when the score is at or over its limit.
export function ratioOf(unit: CddUnit): string {
  const ratio = `${String(unit.total)} / ${String(unit.limit)}`;
  if (unit.status === "violation") {
    return `${ratio} (over by ${String(excessOf(unit))})`;
  }
  return unit.status === "at_limit" ? `${ratio} (at limit)` : ratio;
}

// A label of a unit over its limit starts with the icon. A label cannot have a color of its own.
export function markedTitleOf(unit: CddUnit, title: string): string {
  return unit.status === "violation" ? `${warningIcon} ${title}` : title;
}
