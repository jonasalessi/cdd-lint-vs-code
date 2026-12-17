import { excessOf } from "@app/analysis/excessOf";
import type { CddUnit } from "@app/analysis/report";

const staleLine = "Unsaved changes: the score is from the last saved version.";
const atLimitLine = "At the limit: one more point makes a violation.";

export function tooltipLinesOf(unit: CddUnit, isStale: boolean): string[] {
  return [
    `${unit.kind} ${unit.name}`,
    `ICP ${String(unit.total)} of limit ${String(unit.limit)}`,
    ...statusLinesOf(unit),
    ...unit.items
      .filter((item) => item.count > 0)
      .map((item) => `${item.id}: ${String(item.count)} (${String(item.subtotal)})`),
    ...(isStale ? [staleLine] : []),
  ];
}

function statusLinesOf(unit: CddUnit): string[] {
  if (unit.status === "violation") {
    return [`Over the limit by ${String(excessOf(unit))}`];
  }
  return unit.status === "at_limit" ? [atLimitLine] : [];
}
