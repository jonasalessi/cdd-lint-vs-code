import { pipeline } from "node:stream/promises";
import type yauzl from "yauzl";
import {
  isBinaryEntryName,
  onlyRegularEntry,
  outputStreamOf,
  type ExtractRequest,
} from "./binaryEntry";
import { openZip, openZipEntry, readZipEntries } from "./zipFile";

const zipFileTypeMask = 0o170000;
const zipRegularFileTypes = [0, 0o100000];

export async function extractFromZip(request: ExtractRequest): Promise<void> {
  const zipFile = await openZip(request.archivePath);
  try {
    const entries = (await readZipEntries(zipFile))
      .filter((entry) => isBinaryEntryName(entry.fileName, request.platform))
      .map((entry) => ({ isRegularFile: isRegularZipEntry(entry), source: entry }));
    const entry = onlyRegularEntry(entries, request.platform);
    await pipeline(await openZipEntry(zipFile, entry), outputStreamOf(request));
  } finally {
    zipFile.close();
  }
}

// The upper 16 bits hold the Unix file mode. An archive made on Windows has no mode (0).
function isRegularZipEntry(entry: yauzl.Entry): boolean {
  const fileType = (entry.externalFileAttributes >>> 16) & zipFileTypeMask;
  return zipRegularFileTypes.includes(fileType) && !entry.fileName.endsWith("/");
}
