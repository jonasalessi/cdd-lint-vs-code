import { parseAllDocuments, type Document } from "yaml";
import { refuseManyAliases } from "./refuseManyAliases";

// cdd reads the file with a Go YAML parser, which also ends a line at CR, NEL, LS and PS.
const otherLineBreaks = /\r\n?|[\u0085\u2028\u2029]/g;

// The documents of a configuration, read as close to cdd as this parser can. cdd applies the "<<"
// merge key. A trailing "---" makes a second, empty document. It throws for invalid YAML.
export function parseConfigDocuments(configText: string): Document[] {
  const text = configText.replace(otherLineBreaks, "\n");
  const documents: Document[] = [...parseAllDocuments(text, { merge: true })];
  documents.forEach(refuseInvalid);
  return documents;
}

function refuseInvalid(document: Document): void {
  const [error] = document.errors;
  if (error !== undefined) {
    throw error;
  }
  refuseManyAliases(document);
}
