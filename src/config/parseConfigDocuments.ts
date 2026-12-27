import { parseAllDocuments, type Document } from "yaml";
import { refuseManyAliases } from "./refuseManyAliases";

// cdd reads the file with a Go YAML parser, which also ends a line at CR, NEL, LS and PS.
const otherLineBreaks = /\r\n?|[\u0085\u2028\u2029]/g;

// The documents of a configuration, read as close to cdd as this parser can. cdd applies the "<<"
// merge key. A trailing "---" makes a second, empty document. It throws for invalid YAML.
// Each mapping is a Map.
export function parseConfigDocuments(configText: string): unknown[] {
  const text = configText.replace(otherLineBreaks, "\n");
  return [...parseAllDocuments(text, { merge: true })].map(valueOf);
}

function valueOf(document: Document): unknown {
  const [error] = document.errors;
  if (error !== undefined) {
    throw error;
  }
  refuseManyAliases(document);
  // A plain object needs each key as a string, which is slow for a key that is a collection.
  return document.toJS({ mapAsMap: true });
}
