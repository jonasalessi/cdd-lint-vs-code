import type { Readable } from "node:stream";

export type DownloadResponse = Readable & {
  statusCode?: number;
  headers: { location?: string; "content-length"?: string };
};

export type DownloadClientRequest = {
  on: (event: "error", listener: (error: Error) => void) => unknown;
};

export type HttpsGetFunction = (
  url: string,
  options: { signal: AbortSignal },
  onResponse: (response: DownloadResponse) => void,
) => DownloadClientRequest;

export type DownloadProgress = { incrementPercent: number | undefined };
