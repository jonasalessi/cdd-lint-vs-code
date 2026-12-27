import { visit, type Document } from "yaml";
import { ConfigLimitError } from "./ConfigLimitError";

const maxAliases = 20;

// To resolve an alias, the parser walks through the complete document. Thousands of aliases in a
// small file can then block the extension host for many seconds.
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
