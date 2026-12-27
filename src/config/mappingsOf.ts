import { isMap, type Document, type YAMLMap } from "yaml";
import { mergeSourcesOf } from "./mergeSourcesOf";
import { targetOf } from "./targetOf";

// A mapping and all the mappings that it merges. A key of an earlier mapping wins over the same key
// of a later one, as in cdd. Each mapping is there once, so nested merges cannot multiply the work.
export function mappingsOf(document: Document, node: unknown): ReadonlySet<YAMLMap> {
  const mappings = new Set<YAMLMap>();
  addMappings(document, node, mappings);
  return mappings;
}

function addMappings(document: Document, node: unknown, mappings: Set<YAMLMap>): void {
  const mapping = targetOf(document, node);
  if (!isMap(mapping)) {
    throw new Error("A merge key (<<) accepts only mappings");
  }
  if (mappings.has(mapping)) {
    return;
  }
  mappings.add(mapping);
  for (const source of mergeSourcesOf(document, mapping)) {
    addMappings(document, source, mappings);
  }
}
