import type { Readable } from "node:stream";
import yauzl from "yauzl";

// Promise forms of the callbacks of yauzl.

export function openZip(archivePath: string): Promise<yauzl.ZipFile> {
  return new Promise((resolve, reject) => {
    yauzl.open(archivePath, { autoClose: false }, (error, zipFile) =>
      error ? reject(error) : resolve(zipFile),
    );
  });
}

export function readZipEntries(zipFile: yauzl.ZipFile): Promise<yauzl.Entry[]> {
  return new Promise((resolve, reject) => {
    const entries: yauzl.Entry[] = [];
    zipFile.on("entry", (entry: yauzl.Entry) => entries.push(entry));
    zipFile.on("end", () => resolve(entries));
    zipFile.on("error", reject);
  });
}

export function openZipEntry(zipFile: yauzl.ZipFile, entry: yauzl.Entry): Promise<Readable> {
  return new Promise((resolve, reject) => {
    zipFile.openReadStream(entry, (error, stream) => (error ? reject(error) : resolve(stream)));
  });
}
