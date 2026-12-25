// Usage: node scripts/fetch-cdd.mjs [output directory]
// Prints the path of the binary on stdout. All other messages go to stderr.
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { extract as extractTar } from "tar";
import yauzl from "yauzl";

const version = "v0.7.1";
const releaseUrl = `https://github.com/jonasalessi/cdd-lint/releases/download/${version}`;
const defaultOutputDirectory = ".cdd-bin";

// Keep these values equal to section 2.5 of the plan and to src/binary/pinnedRelease.ts.
const assets = {
  "darwin-x64": {
    name: "cdd_0.7.1_darwin_amd64.tar.gz",
    sha256: "1d2529fad8e639641dba92c3ccbc6d9d849cdb2fffe81b14c5d382e733590d3b",
  },
  "darwin-arm64": {
    name: "cdd_0.7.1_darwin_arm64.tar.gz",
    sha256: "4dbcd4d9cbdb84b0d385c2b5fc4cdd7bd355dc549092d6f5ce2746514f06831e",
  },
  "linux-x64": {
    name: "cdd_0.7.1_linux_amd64.tar.gz",
    sha256: "4c51edebb220823966a1dc09a33ecb8a0b4c5c155e4b3dd307172d99bf7e6aac",
  },
  "linux-arm64": {
    name: "cdd_0.7.1_linux_arm64.tar.gz",
    sha256: "0ca51c8c6956f67e796a28156ec6872fee01f4fd4d7ee2467dfaee2ea81bba56",
  },
  "win32-x64": {
    name: "cdd_0.7.1_windows_amd64.zip",
    sha256: "7c3af699d218003e35076071264d77045300e11bbbaa4eec3c27a70b90126892",
  },
};

function selectAsset() {
  const host = `${process.platform}-${process.arch}`;
  const asset = assets[host];
  if (!asset) {
    throw new Error(`No prebuilt CDD binary exists for ${host}.`);
  }
  return asset;
}

async function download(asset, archivePath) {
  const response = await fetch(`${releaseUrl}/${asset.name}`);
  if (!response.ok) {
    throw new Error(`Download of ${asset.name} failed with status ${response.status}.`);
  }
  await writeFile(archivePath, Buffer.from(await response.arrayBuffer()));
}

async function verifyChecksum(asset, archivePath) {
  const actual = createHash("sha256")
    .update(await readFile(archivePath))
    .digest("hex");
  if (actual !== asset.sha256) {
    throw new Error(`SHA-256 of ${asset.name} is ${actual}, expected ${asset.sha256}.`);
  }
}

function isTarBinaryEntry(entryPath, entry) {
  return entry.type === "File" && (entryPath === "./cdd" || entryPath === "cdd");
}

async function extractFromTar(archivePath, outputDirectory) {
  await extractTar({ file: archivePath, cwd: outputDirectory, filter: isTarBinaryEntry });
  return join(outputDirectory, "cdd");
}

function openZip(archivePath) {
  return new Promise((resolveOpen, rejectOpen) => {
    yauzl.open(archivePath, { lazyEntries: false, autoClose: false }, (error, zipFile) =>
      error ? rejectOpen(error) : resolveOpen(zipFile),
    );
  });
}

function findZipBinaryEntry(zipFile) {
  return new Promise((resolveEntry, rejectEntry) => {
    let binaryEntry;
    zipFile.on("entry", (entry) => {
      if (entry.fileName === "cdd.exe") binaryEntry = entry;
    });
    zipFile.on("end", () => resolveEntry(binaryEntry));
    zipFile.on("error", rejectEntry);
  });
}

function openZipEntry(zipFile, entry) {
  return new Promise((resolveStream, rejectStream) => {
    zipFile.openReadStream(entry, (error, stream) =>
      error ? rejectStream(error) : resolveStream(stream),
    );
  });
}

async function extractFromZip(archivePath, outputDirectory) {
  const zipFile = await openZip(archivePath);
  try {
    return await extractZipBinary(zipFile, outputDirectory);
  } finally {
    zipFile.close();
  }
}

async function extractZipBinary(zipFile, outputDirectory) {
  const binaryEntry = await findZipBinaryEntry(zipFile);
  if (!binaryEntry) {
    throw new Error("The archive has no cdd.exe entry.");
  }
  const binaryPath = join(outputDirectory, "cdd.exe");
  await pipeline(await openZipEntry(zipFile, binaryEntry), createWriteStream(binaryPath));
  return binaryPath;
}

function extractBinary(archivePath, outputDirectory) {
  const extract = archivePath.endsWith(".zip") ? extractFromZip : extractFromTar;
  return extract(archivePath, outputDirectory);
}

async function fetchBinary(asset, outputDirectory) {
  const stagingDirectory = await mkdtemp(join(outputDirectory, "staging-"));
  try {
    const archivePath = join(stagingDirectory, asset.name);
    await download(asset, archivePath);
    await verifyChecksum(asset, archivePath);
    return await extractBinary(archivePath, outputDirectory);
  } finally {
    await rm(stagingDirectory, { recursive: true, force: true });
  }
}

const asset = selectAsset();
const outputDirectory = resolve(process.argv[2] ?? defaultOutputDirectory, version);
await mkdir(outputDirectory, { recursive: true });
console.error(`Downloading ${asset.name}`);
const binaryPath = await fetchBinary(asset, outputDirectory);
await chmod(binaryPath, 0o755);
console.error(`SHA-256 verified: ${asset.sha256}`);
console.log(binaryPath);
