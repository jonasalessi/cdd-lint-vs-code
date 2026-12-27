import { visit, type Document } from "yaml";
import { ConfigLimitError } from "./ConfigLimitError";

const maxAliases = 20;

// To resolve an alias, the parser can walk through the complete document for each alias in its
// anchor. A small file with nested anchors can then block the extension host for minutes.
export function refuseManyAliases(document: Document): void {
  let aliases = 0;
  visit(document, { Alias: () => void aliases++ });
  if (aliases > maxAliases) {
    throw new ConfigLimitError(
      `The file has more than ${maxAliases} aliases, the limit of the extension. ` +
        "Replace some aliases with their values",
    );
  }
}
