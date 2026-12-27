import { isAlias, isMap, isScalar, type Document, type Pair } from "yaml";
import { ConfigLimitError } from "./ConfigLimitError";
import { mappingsOf } from "./mappingsOf";
import { hasMergeTag, isMergeKey } from "./mergeSourcesOf";
import { targetOf } from "./targetOf";

// The keys of a mapping, with the node of each value. A key that is a collection stays a node.
export type Settings = ReadonlyMap<unknown, unknown>;

// It reads only this mapping and those that it merges, because the conversion of a complete
// document can block the extension host for many seconds. A node that is not a mapping has no keys.
export function settingsOf(document: Document, node: unknown): Settings {
  const settings = new Map<unknown, unknown>();
  for (const { key, value } of pairsOf(document, targetOf(document, node))) {
    const name = nameOf(key);
    if (!settings.has(name)) {
      settings.set(name, targetOf(document, value));
    }
  }
  return settings;
}

function pairsOf(document: Document, node: unknown): Pair[] {
  const mappings = isMap(node) ? [...mappingsOf(document, node)] : [];
  return mappings.flatMap((mapping) => mapping.items).filter((pair) => !isMergeKey(pair.key));
}

// An alias can repeat a key of the same mapping, and the parser does not report it. cdd can then
// use the other value.
function nameOf(key: unknown): unknown {
  if (isAlias(key)) {
    throw new ConfigLimitError(
      `The extension does not read the alias *${key.source} as a key. Replace it with its value`,
    );
  }
  if (hasMergeTag(key)) {
    return key.source;
  }
  return isScalar(key) ? key.value : key;
}
