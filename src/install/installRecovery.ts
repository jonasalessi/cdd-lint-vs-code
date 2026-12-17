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
    const actions = [retryAction, selectBinaryAction];
    const answer = await flow.ui.askAfterFailure(failureMessage(outcome.reason), actions);
    await recover(answer, flow, retry);
  }
}

async function recover(
  answer: string | undefined,
  flow: InstallFlow,
  retry: () => Promise<void>,
): Promise<void> {
  if (answer === retryAction) {
    await retry();
  } else if (answer === selectBinaryAction) {
    flow.ui.selectBinary();
  }
}
