import type { DocumentUnit } from "@app/analysis/documentUnits";
import { undeclaredKinds } from "@app/analysis/unitKinds";
import { scoreTitleOf, shareTitleOf } from "./scoreTitle";
import { unitFunctionSharesOf, type DocumentText } from "./unitFunctionShares";
import { tooltipLinesOf } from "./unitTooltip";

// A score label, and on some of them the toggle of the ICP details.
export type UnitLens = {
  // 0-based line of the document.
  line: number;
  scoreTitle: string;
  tooltipLines: string[];
  toggleTitle?: string;
};

export type DocumentView = DocumentText & {
  isStale: boolean;
  toggleTitle: string;
};

// A group has no declaration in the document, so its functions carry its score. A type declared
// in the document carries its own score, and its methods repeat it. The first label of a unit has
// the toggle.
export function lensesOfUnit(unit: DocumentUnit, view: DocumentView): UnitLens[] {
  const tooltipLines = tooltipLinesOf(unit, view.isStale);
  const functionLabels = unitFunctionSharesOf(unit, view).map(({ line, points }) => {
    return { line, scoreTitle: shareTitleOf(unit, points), tooltipLines };
  });
  const unitLabel = { line: unit.line - 1, scoreTitle: scoreTitleOf(unit), tooltipLines };
  const isCarriedByFunctions = isGroup(unit) && functionLabels.length > 0;
  const labels = isCarriedByFunctions ? functionLabels : [unitLabel, ...functionLabels];
  return labels.map((label, index) =>
    index === 0 ? { ...label, toggleTitle: view.toggleTitle } : label,
  );
}

function isGroup(unit: DocumentUnit): boolean {
  return !unit.isDeclaredInDocument || undeclaredKinds.includes(unit.kind);
}
