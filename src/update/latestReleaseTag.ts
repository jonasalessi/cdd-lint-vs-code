import type { DownloadResponse, HttpsGetFunction } from "@app/install/downloadTypes";

export const latestReleaseUrl = "https://github.com/jonasalessi/cdd-lint/releases/latest";

const tagPathPrefix = "/jonasalessi/cdd-lint/releases/tag/";
const requestTimeLimitMs = 10_000;

// GitHub answers /releases/latest with a redirect to /releases/tag/<tag>. One request with no
// redirect gives the tag, with no API call and no token.
export async function fetchLatestReleaseTag(httpsGet: HttpsGetFunction): Promise<string> {
  const signal = AbortSignal.timeout(requestTimeLimitMs);
  const response = await new Promise<DownloadResponse>((resolve, reject) => {
    httpsGet(latestReleaseUrl, { signal }, resolve).on("error", reject);
  });
  response.resume();
  return tagOfLocation(response.headers.location);
}

export function tagOfLocation(location: string | undefined): string {
  const target =
    location !== undefined && URL.canParse(location, latestReleaseUrl)
      ? new URL(location, latestReleaseUrl)
      : undefined;
  if (!isReleaseTagUrl(target)) {
    throw new Error(`The latest release has no tag location: ${location}.`);
  }
  return decodeURIComponent(target.pathname.slice(tagPathPrefix.length));
}

function isReleaseTagUrl(target: URL | undefined): target is URL {
  return (
    target?.protocol === "https:" &&
    target.hostname === "github.com" &&
    target.pathname.startsWith(tagPathPrefix)
  );
}
