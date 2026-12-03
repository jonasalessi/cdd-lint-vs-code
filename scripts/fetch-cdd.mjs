// Usage: node scripts/fetch-cdd.mjs [output directory]
// Prints the path of the binary on stdout. All other messages go to stderr.
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { extract as extractTar } from "tar";
import yauzl from "yauzl";

const version = "v0.4.0";
const releaseUrl = `https://github.com/jonasalessi/cdd-lint/releases/download/${version}`;
const defaultOutputDirectory = ".cdd-bin";

// Keep these values equal to section 2.5 of the plan and to src/binary/pinnedRelease.ts.
const assets = {
  "darwin-x64": {
    name: "cdd_0.4.0_darwin_amd64.tar.gz",
    sha256: "87deb86562e1283d17306b283f396cfe5701347e9b6e1296cddd8b469c66ef48",
  },
  "darwin-arm64": {
    name: "cdd_0.4.0_darwin_arm64.tar.gz",
    sha256: "df2774a049ebe0ce79208253c1d16731c265e986a9a4b6a7e74829ff7d85f823",
  },
  "linux-x64": {
    name: "cdd_0.4.0_linux_amd64.tar.gz",
    sha256: "070e5c0b943a6198d3d900e0771066b7802b28d47b7cc179d0a407e69598b14c",
  },
  "linux-arm64": {
    name: "cdd_0.4.0_linux_arm64.tar.gz",
    sha256: "6a948574b0d8fb83a94839f4d964d85427b1ad7e6d85925e01bc126276bd3702",
  },
  "win32-x64": {
    name: "cdd_0.4.0_windows_amd64.zip",
    sha256: "70e4299bf2cac326c116522eab260c411f97a015892df1c891096aa8f0c1931a",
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
