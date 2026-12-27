export type ReporterSection = ReadonlyMap<unknown, unknown>;

// The reporter section of a document, empty when the document has none.
export function reporterSectionOf(config: unknown): ReporterSection {
  const reporter: unknown = config instanceof Map ? config.get("reporter") : undefined;
  return reporter instanceof Map ? reporter : new Map();
}
