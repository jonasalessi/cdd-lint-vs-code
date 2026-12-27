import { isAlias, type Document } from "yaml";

// The node that an alias stands for, or the node itself when it is not an alias.
export function targetOf(document: Document, node: unknown): unknown {
  if (!isAlias(node)) {
    return node;
  }
  const target = node.resolve(document);
  if (target === undefined) {
    throw new Error(`The alias *${node.source} has no anchor before it`);
  }
  return target;
}
