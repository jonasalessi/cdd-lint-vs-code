import { logTextOf } from "@app/problems/problemText";
import { updateCheckFailed } from "@app/problems/updateProblems";
import { checkClaimsIn } from "./checkClaim";
import { currentBinaryOf } from "./currentBinary";
import { decideUpdate } from "./decideUpdate";
import { fetchLatestReleaseTag } from "./latestReleaseTag";
import { skippedTagOf } from "./skippedVersion";
import { offer } from "./updateOffer";
import { latestKnownTag } from "./updateSchedule";
import type { UpdateFlow } from "./updateTypes";

// A failed check, download or installation is logged only. The current binary stays.
export async function checkForUpdate(flow: UpdateFlow): Promise<void> {
  if (flow.mode === "off") {
    return;
  }
  try {
    await checkAndOffer(flow);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    flow.log(logTextOf(updateCheckFailed.of(reason)));
  }
}

async function checkAndOffer(flow: UpdateFlow): Promise<void> {
  const current = await currentBinaryOf(flow);
  if (current === undefined) {
    return;
  }
  const fetchTag = () => fetchLatestReleaseTag(flow.httpsGet);
  const claims = checkClaimsIn(flow.storageDir);
  const latestTag = await latestKnownTag({ state: flow.state, claims, now: flow.now, fetchTag });
  if (latestTag === undefined) {
    return;
  }
  const skippedTag = skippedTagOf(flow.state);
  const offered = decideUpdate({ latestTag, currentToken: current.versionToken, skippedTag });
  if (offered !== undefined) {
    await offer(offered.tag, current, flow);
  }
}
