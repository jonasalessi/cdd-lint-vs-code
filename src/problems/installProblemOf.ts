import type { Problem } from "./problem";
import { installationFailed } from "./installProblems";
import { ProblemError } from "./ProblemError";

// A step that knows its problem throws it. Any other error of an installation comes from the
// file system.
export function installProblemOf(error: unknown): Problem {
  if (error instanceof ProblemError) {
    return error.problem;
  }
  return installationFailed.of(error instanceof Error ? error.message : String(error));
}
