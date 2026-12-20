import { unitsWithLineIn } from "@app/analysis/declaredUnits";
import type { DocumentRecord } from "@app/analysis/documentRecord";
import { lensLineOf, type LineTextAt } from "./lensLine";
import { scoreTitleOf } from "./scoreTitle";
import { tooltipLinesOf } from "./unitTooltip";

export type LensSource = {
  record: DocumentRecord | undefined;
  lineCount: number;
  lineTextAt: LineTextAt;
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
  const { record, lineCount, lineTextAt, showCodeLens, areDetailsShown } = source;
  if (record === undefined || !showCodeLens) {
    return [];
  }
  const toggleTitle = areDetailsShown ? "Hide ICP Details" : "Show ICP Details";
  return unitsWithLineIn(record.units, lineCount)
    .filter((unit) => unit.total > 0)
    .map((unit) => ({
      line: lensLineOf(unit, lineTextAt),
      scoreTitle: scoreTitleOf(unit),
      tooltipLines: tooltipLinesOf(unit, record.isStale),
      toggleTitle,
    }));
}
