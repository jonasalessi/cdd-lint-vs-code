import { createWriteStream, type WriteStream } from "node:fs";
import { binaryFileName } from "@app/binary/managedBinaryPath";
import { archiveNotValid } from "@app/problems/installProblems";

export type ExtractRequest = {
  archivePath: string;
  // The extension selects this path. An entry name is never a part of it.
  outputPath: string;
  platform: NodeJS.Platform;
};

export type BinaryEntry<Source> = {
  isRegularFile: boolean;
  source: Source;
};

export const binaryMode = 0o755;

export function isBinaryEntryName(entryName: string, platform: NodeJS.Platform): boolean {
  const fileName = binaryFileName(platform);
  return entryName === fileName || entryName === `./${fileName}`;
}

// The archive must have exactly one binary entry, and it must be a regular file.
export function onlyRegularEntry<Source>(
  entries: BinaryEntry<Source>[],
  platform: NodeJS.Platform,
): Source {
  const [entry] = entries;
  if (entry === undefined || entries.length > 1) {
    throw archiveNotValid.error(`The archive must have one ${binaryFileName(platform)} entry.`);
  }
  if (entry.isRegularFile) {
    return entry.source;
  }
  throw archiveNotValid.error(
    `The ${binaryFileName(platform)} entry of the archive is not a regular file.`,
  );
}

export function outputStreamOf(request: ExtractRequest): WriteStream {
  return createWriteStream(request.outputPath, { mode: binaryMode });
}
