import type { Problem } from "@app/problems/problem";
import { learnMoreAction } from "@app/problems/problemText";
import {
  failureMessage,
  installedMessage,
  retryAction,
  selectBinaryAction,
} from "./installMessages";
import type { InstallFlow, InstallOutcome } from "./installTypes";

// Tells the user the outcome. After a failure, the user can retry or select another binary.
export async function reportOutcome(
  outcome: InstallOutcome,
  flow: InstallFlow,
  retry: () => Promise<void>,
): Promise<void> {
  if (outcome.kind === "installed") {
    flow.onInstalled();
    flow.ui.showInformation(installedMessage);
  } else if (outcome.kind === "failed") {
    await askAndRecover(outcome.problem, flow, retry);
  }
}

async function askAndRecover(
  problem: Problem,
  flow: InstallFlow,
  retry: () => Promise<void>,
): Promise<void> {
  const recoveries: Record<string, () => unknown> = {
    [retryAction]: retry,
    [selectBinaryAction]: flow.ui.selectBinary,
    [learnMoreAction]: () => flow.ui.openLink(problem.docsUrl),
  };
  const answer = await flow.ui.askAfterFailure(failureMessage(problem), Object.keys(recoveries));
  await recoveries[answer ?? ""]?.();
}
