import type { DocumentRecord } from "@app/analysis/documentRecord";
import type { DocumentUnit } from "@app/analysis/documentUnits";
import type { CddOccurrence } from "@app/analysis/report";
import { violationOf } from "@app/analysis/unitFixtures";

export function occurrenceOf(fields: Partial<CddOccurrence> = {}): CddOccurrence {
  return {
    item: "conditional_branch",
    path: "src/order.ts",
    line: 4,
    col: 5,
    end_line: 4,
    end_col: 20,
    count: 1,
    points: 1,
    ...fields,
  };
}

export function unitOf(
  occurrences: CddOccurrence[],
  fields: Partial<DocumentUnit> = {},
): DocumentUnit {
  return violationOf({ total: 8, limit: 7, occurrences, ...fields });
}

export function recordOf(
  units: DocumentUnit[],
  fields: Partial<DocumentRecord> = {},
): DocumentRecord {
  return { state: "measured", units, blocked: false, isStale: false, ...fields };
}
