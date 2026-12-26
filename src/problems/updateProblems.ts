import { defineProblem } from "./problem";

export const updateCheckFailed = defineProblem({
  code: "X5001",
  title: "Update check failed",
  message: (reason: string) => reason,
  hint: "Check your connection to github.com. The current binary stays in use.",
});
