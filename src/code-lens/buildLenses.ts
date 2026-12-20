import { unitsWithLineIn } from "@app/analysis/declaredUnits";
import type { DocumentRecord } from "@app/analysis/documentRecord";
import { goFunctionLinesOf, type LineTextAt } from "./goFunctionLine";
import { lensesOfUnit, type DocumentView, type UnitLens } from "./unitLenses";

export type LensSource = {
  record: DocumentRecord | undefined;
  languageId: string;
  lineCount: number;
  lineTextAt: LineTextAt;
  showCodeLens: boolean;
  areDetailsShown: boolean;
};

export function buildLenses(source: LensSource): UnitLens[] {
  const { record, showCodeLens } = source;
  if (record === undefined || !showCodeLens) {
    return [];
  }
  const view = viewOf(source, record);
  return unitsWithLineIn(record.units, source.lineCount)
    .filter((unit) => unit.total > 0)
    .flatMap((unit) => lensesOfUnit(unit, view));
}

// The lookup of the functions is made once, so that every unit of the document shares it.
function viewOf(source: LensSource, record: DocumentRecord): DocumentView {
  return {
    languageId: source.languageId,
    lineCount: source.lineCount,
    functionLineAt: goFunctionLinesOf(source.lineTextAt),
    isStale: record.isStale,
    toggleTitle: source.areDetailsShown ? "Hide ICP Details" : "Show ICP Details",
  };
}
