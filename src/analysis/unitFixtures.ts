import type { DocumentUnit } from "./documentUnits";

export function documentUnitOf(fields: Partial<DocumentUnit> = {}): DocumentUnit {
  return {
    name: "Order",
    kind: "class",
    files: ["src/order.ts"],
    line: 1,
    col: 14,
    side: "production",
    total: 4,
    limit: 10,
    status: "ok",
    items: [],
    isDeclaredInDocument: true,
    ...fields,
  };
}

export function violationOf(fields: Partial<DocumentUnit> = {}): DocumentUnit {
  return documentUnitOf({ total: 12, status: "violation", ...fields });
}
