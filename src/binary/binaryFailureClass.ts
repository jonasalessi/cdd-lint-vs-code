import type { ExecFileException } from "node:child_process";

export type BinaryFailureClass =
  "not-absolute" | "not-found" | "not-executable" | "timeout" | "not-cdd" | "unsupported-version";

const notFoundCodes = ["ENOENT", "ENOTDIR"];
const nodeErrorCodePrefix = "ERR_";

// The failure class of a `cdd version` run that ended with an error.
export function failureClassOf(error: ExecFileException): BinaryFailureClass {
  if (error.killed === true) {
    return "timeout";
  }
  // Node sets a system error code (ENOENT, EACCES) only when the process did not start.
  const { code } = error;
  if (typeof code !== "string" || code.startsWith(nodeErrorCodePrefix)) {
    return "not-cdd";
  }
  return notFoundCodes.includes(code) ? "not-found" : "not-executable";
}
