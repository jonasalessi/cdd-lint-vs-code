import type { DocumentRecord } from "@app/analysis/documentRecord";
import type { CddUnit } from "@app/analysis/report";
import { isCursorOnOccurrence, type Cursor } from "./cursorOnOccurrence";
import { scoredOccurrencesOf } from "./scoredOccurrences";

export function buildHoverLines(record: DocumentRecord | undefined, cursor: Cursor): string[] {
  const matches = scoredOccurrencesOf(record).filter(({ occurrence }) =>
    isCursorOnOccurrence(cursor, occurrence),
  );
  const occurrenceLines = matches.map(
    ({ occurrence }) => `${occurrence.item}: +${String(occurrence.points)} ICP`,
  );
  const units = new Set(matches.map(({ unit }) => unit));
  return [...occurrenceLines, ...[...units].map(unitLineOf)];
}

function unitLineOf(unit: CddUnit): string {
  return `${unit.kind} ${unit.name}: ICP ${String(unit.total)} of limit ${String(unit.limit)}`;
}
