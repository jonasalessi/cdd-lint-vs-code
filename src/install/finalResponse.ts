import { downloadFailed } from "@app/problems/installProblems";
import type { DownloadResponse, HttpsGetFunction } from "./downloadTypes";
import { isAllowedDownloadUrl, redirectTargetOf } from "./downloadUrl";

export type Hop = {
  url: string;
  signal: AbortSignal;
  httpsGet: HttpsGetFunction;
};

export const maxRedirects = 5;

const redirectStatuses = [301, 302, 303, 307, 308];

// Follows the redirects to the response with status 200. Each hop must have an allowed URL.
export async function openFinalResponse(
  hop: Hop,
  redirectsLeft: number,
): Promise<DownloadResponse> {
  const response = await openAllowedUrl(hop);
  const isRedirect = redirectStatuses.includes(response.statusCode ?? 0);
  const location = isRedirect ? response.headers.location : undefined;
  if (location === undefined) {
    return successfulResponse(response);
  }
  response.resume();
  if (redirectsLeft === 0) {
    throw downloadFailed.error(`The download has more than ${maxRedirects} redirects.`);
  }
  return openFinalResponse({ ...hop, url: redirectTargetOf(location, hop.url) }, redirectsLeft - 1);
}

function openAllowedUrl(hop: Hop): Promise<DownloadResponse> {
  if (!isAllowedDownloadUrl(hop.url)) {
    return Promise.reject(downloadFailed.error(`The download URL ${hop.url} is not allowed.`));
  }
  return new Promise((resolve, reject) => {
    hop.httpsGet(hop.url, { signal: hop.signal }, resolve).on("error", (error) => {
      reject(hop.signal.aborted ? error : downloadFailed.error(error.message));
    });
  });
}

function successfulResponse(response: DownloadResponse): DownloadResponse {
  if (response.statusCode === 200) {
    return response;
  }
  response.resume();
  throw downloadFailed.error(`The download failed with HTTP status ${response.statusCode}.`);
}
