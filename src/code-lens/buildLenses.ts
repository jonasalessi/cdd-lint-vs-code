import { declaredUnitsOf } from "@app/analysis/declaredUnits";
import type { DocumentRecord } from "@app/analysis/documentRecord";
import type { CddUnit } from "@app/analysis/report";
import { tooltipLinesOf } from "./unitTooltip";

export type LensSource = {
  record: DocumentRecord | undefined;
  lineCount: number;
  showCodeLens: boolean;
  areDetailsShown: boolean;
};

// The two lenses of one code unit: the score, and the toggle of the ICP details.
export type UnitLens = {
  // 0-based line of the document.
  line: number;
  scoreTitle: string;
  tooltipLines: string[];
  toggleTitle: string;
};

export function buildLenses(source: LensSource): UnitLens[] {
  const { record, lineCount, showCodeLens, areDetailsShown } = source;
  if (record === undefined || !showCodeLens) {
    return [];
  }
  const toggleTitle = areDetailsShown ? "Hide ICP Details" : "Show ICP Details";
  return declaredUnitsOf(record.units, lineCount)
    .filter((unit) => unit.total > 0)
    .map((unit) => ({
      line: unit.line - 1,
      scoreTitle: scoreTitleOf(unit),
      tooltipLines: tooltipLinesOf(unit, record.isStale),
      toggleTitle,
    }));
}

// A unit at its limit passes, so its marker is in the title and not a diagnostic.
function scoreTitleOf(unit: CddUnit): string {
  const score = `ICP: ${String(unit.total)} / ${String(unit.limit)}`;
  return unit.status === "at_limit" ? `${score} (at limit)` : score;
}
