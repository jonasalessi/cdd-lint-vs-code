// Version 2 of the editor contract of cdd-lint (docs/editor-integration.md, from cdd v0.5.0).

export type CddItem = {
  id: string;
  count: number;
  points: number;
  subtotal: number;
};

// The positions are 1-based. The columns count UTF-8 bytes, and the end column is exclusive.
export type CddOccurrence = {
  item: string;
  path: string;
  line: number;
  col: number;
  end_line: number;
  end_col: number;
  count: number;
  points: number;
};

export type UnitStatus = "ok" | "at_limit" | "violation";

export type CddUnit = {
  name: string;
  kind: string;
  // The declaration file is first.
  files: string[];
  line: number;
  col: number;
  side: string;
  limit: number;
  total: number;
  status: UnitStatus;
  items: CddItem[];
  occurrences?: CddOccurrence[];
};

export type CddFile = {
  path: string;
  language: string;
  // The units declared in this file, also when they have members in other files.
  units: CddUnit[];
  warnings?: string[];
};

export type CddReport = {
  root: string;
  blocked: boolean;
  filter: "violations" | "all";
  explain: boolean;
  partial: boolean;
  elapsed_ms: number;
  files: CddFile[];
  uncovered: unknown[];
  warnings?: string[];
  summary: { units: number; violations: number; at_limit: number };
};
