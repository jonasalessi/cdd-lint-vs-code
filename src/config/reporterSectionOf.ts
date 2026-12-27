import type { Document } from "yaml";
import { settingsOf, type Settings } from "./settingsOf";

// The reporter section of a document, empty when the document has none.
export function reporterSectionOf(document: Document): Settings {
  return settingsOf(document, settingsOf(document, document.contents).get("reporter"));
}
