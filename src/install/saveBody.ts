import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import type { DownloadProgress, DownloadResponse } from "./downloadTypes";

export type SaveTarget = {
  destinationPath: string;
  signal: AbortSignal;
  onProgress?: (progress: DownloadProgress) => void;
};

// Writes the body to the destination, and reports each chunk as a part of the content length.
export async function saveBody(response: DownloadResponse, target: SaveTarget): Promise<void> {
  const totalBytes = Number(response.headers["content-length"]);
  response.on("data", (chunk: Buffer) => {
    const incrementPercent = totalBytes > 0 ? (chunk.length / totalBytes) * 100 : undefined;
    target.onProgress?.({ incrementPercent });
  });
  await pipeline(response, createWriteStream(target.destinationPath), { signal: target.signal });
}
