import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { list, type ReadEntry } from "tar";
import {
  isBinaryEntryName,
  onlyRegularEntry,
  outputStreamOf,
  type BinaryEntry,
  type ExtractRequest,
} from "./binaryEntry";

export async function extractFromTar(request: ExtractRequest): Promise<void> {
  const entries: BinaryEntry<undefined>[] = [];
  await list({
    file: request.archivePath,
    onEntry: async (entry) => {
      if (isBinaryEntryName(entry.path, request.platform)) {
        entries.push(await readTarEntry(entry, entries.length === 0, request));
      }
    },
  });
  onlyRegularEntry(entries, request.platform);
}

// tar gives the content of an entry only while it reads that entry, so the first entry is written
// before the check of the other entries. A later failure leaves the file to the staging cleanup.
async function readTarEntry(
  entry: ReadEntry,
  isFirst: boolean,
  request: ExtractRequest,
): Promise<BinaryEntry<undefined>> {
  const isRegularFile = entry.type === "File";
  if (isRegularFile && isFirst) {
    await pipeline(Readable.fromWeb(entry.body), outputStreamOf(request));
  }
  return { isRegularFile, source: undefined };
}
