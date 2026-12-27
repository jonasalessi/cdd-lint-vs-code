import { isScalar, isSeq, type Document, type YAMLMap } from "yaml";
import { targetOf } from "./targetOf";

// The parser gives a symbol as the value of a merge key. A "<<" with quotes or with another tag is a
// string, and cdd does not merge its value.
export function isMergeKey(key: unknown): boolean {
  return isScalar(key) && typeof key.value === "symbol";
}

// The nodes that a mapping merges with "<<", in the order in which cdd applies them.
export function mergeSourcesOf(document: Document, mapping: YAMLMap): unknown[] {
  return mapping.items
    .filter((pair) => isMergeKey(pair.key))
    .map((pair) => targetOf(document, pair.value))
    .flatMap((source) => (isSeq(source) ? source.items : [source]));
}
