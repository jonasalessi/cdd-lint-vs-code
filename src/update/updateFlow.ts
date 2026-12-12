import { join, sep } from "node:path";
import { validateBinary } from "@app/binary/validateBinary";
import { applyUpdate, type UpdateInstall } from "./applyUpdate";
import { decideUpdate } from "./decideUpdate";
import { fetchLatestReleaseTag } from "./latestReleaseTag";
import { latestKnownTag, type UpdateState } from "./updateSchedule";
import { upgradeAdviceOf } from "./upgradeAdvice";

export type UpdateMode = "prompt" | "auto" | "off";

export type UpdateFlow = UpdateInstall & {
  mode: UpdateMode;
  homeDir: string;
  state: UpdateState;
  now: () => number;
  resolveBinaryPath: () => Promise<string | undefined>;
  ask: (message: string, actions: string[]) => PromiseLike<string | undefined>;
};

type CurrentBinary = { binaryPath: string; versionToken: string };

export const updateAction = "Update";
export const skipAction = "Skip this version";
export const skippedTagKey = "cdd.update.skippedTag";

// A failed check, download or installation is logged only. The current binary stays.
export async function checkForUpdate(flow: UpdateFlow): Promise<void> {
  if (flow.mode === "off") {
    return;
  }
  try {
    await checkAndOffer(flow);
  } catch (error) {
    flow.log(`The update check failed: ${reasonOf(error)}`);
  }
}

function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function availableMessage(tag: string): string {
  return `CDD ${tag} is available.`;
}

async function checkAndOffer(flow: UpdateFlow): Promise<void> {
  const current = await currentBinaryOf(flow);
  const offeredTag = current && (await offeredTagOf(current, flow));
  if (current !== undefined && offeredTag !== undefined) {
    await offer(offeredTag, current, flow);
  }
}

async function offeredTagOf(current: CurrentBinary, flow: UpdateFlow) {
  const fetchTag = () => fetchLatestReleaseTag(flow.httpsGet);
  const latestTag = await latestKnownTag({ state: flow.state, now: flow.now, fetchTag });
  const skippedTag = skippedTagOf(flow.state);
  return decideUpdate({ latestTag, currentToken: current.versionToken, skippedTag })?.tag;
}

function skippedTagOf(state: UpdateState): string | undefined {
  const skippedTag = state.get(skippedTagKey);
  return typeof skippedTag === "string" ? skippedTag : undefined;
}

async function currentBinaryOf(flow: UpdateFlow): Promise<CurrentBinary | undefined> {
  const binaryPath = await flow.resolveBinaryPath();
  if (binaryPath === undefined) {
    return undefined;
  }
  const validation = await validateBinary(binaryPath, flow.execFile);
  return validation.isValid ? { binaryPath, versionToken: validation.versionToken } : undefined;
}

function offer(tag: string, current: CurrentBinary, flow: UpdateFlow): Promise<void> {
  return isManaged(current.binaryPath, flow.storageDir)
    ? offerUpdate(tag, flow)
    : adviseUpgrade(tag, current, flow);
}

function isManaged(binaryPath: string, storageDir: string): boolean {
  return binaryPath.startsWith(join(storageDir, "bin") + sep);
}

async function offerUpdate(tag: string, flow: UpdateFlow): Promise<void> {
  const answer =
    flow.mode === "auto"
      ? updateAction
      : await flow.ask(availableMessage(tag), [updateAction, skipAction]);
  await runAnswer(answer, tag, flow);
}

// The extension never replaces a binary from cdd.binaryPath or PATH, also in the "auto" mode.
async function adviseUpgrade(tag: string, current: CurrentBinary, flow: UpdateFlow) {
  const advice = upgradeAdviceOf({ binaryPath: current.binaryPath, homeDir: flow.homeDir });
  const answer = await flow.ask(`${availableMessage(tag)} ${advice}`, [skipAction]);
  if (answer === skipAction) {
    await skipVersion(tag, flow);
  }
}

async function runAnswer(answer: string | undefined, tag: string, flow: UpdateFlow) {
  if (answer === updateAction) {
    await applyUpdate(tag, flow);
  } else if (answer === skipAction) {
    await skipVersion(tag, flow);
  }
}

async function skipVersion(tag: string, flow: UpdateFlow): Promise<void> {
  await flow.state.update(skippedTagKey, tag);
}
