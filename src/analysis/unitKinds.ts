// The kind of the one unit that holds the code of a file that belongs to no type.
export const outsideTypesKind = "outside_types";

// The kinds of the units that no measured file declares. `methods` holds the methods of a Go type
// whose declaring file cdd does not measure, such as an excluded or a generated one.
export const undeclaredKinds: readonly string[] = [outsideTypesKind, "methods"];

// The kind of a unit that is a whole file, as `units: go: file` asks.
export const fileKind = "file";
