import type { DocumentUnit } from "@app/analysis/documentUnits";
import { functionSharesOf, type FunctionShare } from "./functionShares";
import type { FunctionLineAt } from "./goFunctionLine";

export type DocumentText = {
  languageId: string;
  lineCount: number;
  functionLineAt: FunctionLineAt;
};

// Only the functions of Go are found, by the way that gofmt writes them.
export function unitFunctionSharesOf(unit: DocumentUnit, text: DocumentText): FunctionShare[] {
  if (text.languageId !== "go") {
    return [];
  }
  const occurrences = unit.occurrences ?? [];
  const inDocument = occurrences.filter(({ line }) => line <= text.lineCount);
  return functionSharesOf(inDocument, text.functionLineAt);
}
