import type { DocumentRecord } from "@app/analysis/documentRecord";
import type { CddOccurrence } from "@app/analysis/report";
import { lineLabelOf } from "./lineLabel";
import { scoredOccurrencesOf } from "./scoredOccurrences";

export type LineDetailSource = {
  record: DocumentRecord | undefined;
  lineCount: number;
  showDetails: boolean;
};

export type LineDetail = {
  // 0-based line of the document.
  line: number;
  label: string;
};

export function buildLineDetails(source: LineDetailSource): LineDetail[] {
  if (!source.showDetails) {
    return [];
  }
  const occurrences = scoredOccurrencesOf(source.record)
    .map(({ occurrence }) => occurrence)
    .filter(({ line }) => line >= 1 && line <= source.lineCount);
  return [...groupByLine(occurrences)]
    .sort(([firstLine], [secondLine]) => firstLine - secondLine)
    .map(([line, lineOccurrences]) => ({ line: line - 1, label: lineLabelOf(lineOccurrences) }));
}

function groupByLine(occurrences: CddOccurrence[]): Map<number, CddOccurrence[]> {
  const occurrencesOfLine = new Map<number, CddOccurrence[]>();
  for (const occurrence of occurrences) {
    const lineOccurrences = occurrencesOfLine.get(occurrence.line) ?? [];
    occurrencesOfLine.set(occurrence.line, [...lineOccurrences, occurrence]);
  }
  return occurrencesOfLine;
}
