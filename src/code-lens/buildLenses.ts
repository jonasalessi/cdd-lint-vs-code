import { unitsWithLineIn } from "@app/analysis/declaredUnits";
import type { DocumentRecord } from "@app/analysis/documentRecord";
import type { LineTextAt } from "./goFunctionLine";
import { lensesOfUnit, type UnitLens } from "./unitLenses";

export type LensSource = {
  record: DocumentRecord | undefined;
  languageId: string;
  lineCount: number;
  lineTextAt: LineTextAt;
  showCodeLens: boolean;
  areDetailsShown: boolean;
};

export function buildLenses(source: LensSource): UnitLens[] {
  const { record, showCodeLens, areDetailsShown } = source;
  if (record === undefined || !showCodeLens) {
    return [];
  }
  const toggleTitle = areDetailsShown ? "Hide ICP Details" : "Show ICP Details";
  const view = { ...source, isStale: record.isStale, toggleTitle };
  return unitsWithLineIn(record.units, source.lineCount)
    .filter((unit) => unit.total > 0)
    .flatMap((unit) => lensesOfUnit(unit, view));
}
