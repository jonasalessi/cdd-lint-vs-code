import { pinnedVersion } from "@app/binary/pinnedRelease";
import type { Problem } from "@app/problems/problem";
import { noticeTextOf } from "@app/problems/problemText";

export const installAction = "Install";
export const retryAction = "Retry";
export const selectBinaryAction = "Select Binary";

export const approvalQuestion = `Download and install CDD ${pinnedVersion} from github.com?`;
export const installedMessage = `CDD ${pinnedVersion} is installed.`;
export const progressTitle = `Installing CDD ${pinnedVersion}`;

export function alreadyInstalledMessage(version: string): string {
  return `CDD ${version} is already installed.`;
}

export function failureMessage(problem: Problem): string {
  return `CDD ${pinnedVersion} was not installed. ${noticeTextOf(problem)}`;
}
