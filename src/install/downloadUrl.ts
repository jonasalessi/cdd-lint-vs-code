const allowedHost = "github.com";
const allowedHostSuffix = ".githubusercontent.com";

export function isAllowedDownloadUrl(url: string): boolean {
  if (!URL.canParse(url)) {
    return false;
  }
  const { protocol, hostname } = new URL(url);
  const isAllowedHost = hostname === allowedHost || hostname.endsWith(allowedHostSuffix);
  return protocol === "https:" && isAllowedHost;
}

// An invalid location stays as it is, and the check of the next hop rejects it.
export function redirectTargetOf(location: string, currentUrl: string): string {
  return URL.canParse(location, currentUrl) ? new URL(location, currentUrl).href : location;
}
