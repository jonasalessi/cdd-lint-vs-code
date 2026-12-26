import { downloadFailed } from "@app/problems/installProblems";
import { downloadErrorOf } from "./downloadError";
import type { HttpsGetFunction } from "./downloadTypes";
import { maxRedirects, openFinalResponse } from "./finalResponse";
import { saveBody, type SaveTarget } from "./saveBody";

export type DownloadRequest = SaveTarget & {
  url: string;
  timeLimitMs?: number;
};

export const downloadTimeLimitMs = 60_000;

export async function downloadAsset(
  request: DownloadRequest,
  httpsGet: HttpsGetFunction,
): Promise<void> {
  const timeLimitMs = request.timeLimitMs ?? downloadTimeLimitMs;
  const timeLimit = AbortSignal.timeout(timeLimitMs);
  const signal = AbortSignal.any([request.signal, timeLimit]);
  try {
    const response = await openFinalResponse({ url: request.url, signal, httpsGet }, maxRedirects);
    await saveBody(response, { ...request, signal });
  } catch (error) {
    const isTimeLimitError = timeLimit.aborted && !request.signal.aborted;
    throw isTimeLimitError
      ? downloadFailed.error(`The download did not complete in ${timeLimitMs / 1000} seconds.`)
      : downloadErrorOf(error);
  }
}
