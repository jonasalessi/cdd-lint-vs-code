export type ReporterSection = Record<string, unknown>;

// The reporter section of a document, empty when the document has none.
export function reporterSectionOf(config: unknown): ReporterSection {
  const reporter = isRecord(config) ? config.reporter : undefined;
  return isRecord(reporter) ? reporter : {};
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
