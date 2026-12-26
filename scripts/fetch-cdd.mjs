// Usage: node scripts/fetch-cdd.mjs [output directory]
// Prints the path of the binary on stdout. All other messages go to stderr.
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { extract as extractTar } from "tar";
import yauzl from "yauzl";

const version = "v0.8.0";
const releaseUrl = `https://github.com/jonasalessi/cdd-lint/releases/download/${version}`;
const defaultOutputDirectory = ".cdd-bin";

// Keep these values equal to section 2.5 of the plan and to src/binary/pinnedRelease.ts.
const assets = {
  "darwin-x64": {
    name: "cdd_0.8.0_darwin_amd64.tar.gz",
    sha256: "5d472fc14a79022a95a0a2de8f2032b22b62427379394951a9a6422262dd38e2",
  },
  "darwin-arm64": {
    name: "cdd_0.8.0_darwin_arm64.tar.gz",
    sha256: "8124745c0c2a90e3721babf927f8e8e640d33b9e890a917527daf5effe17743f",
  },
  "linux-x64": {
    name: "cdd_0.8.0_linux_amd64.tar.gz",
    sha256: "ef242fb4d7584dfd0039bbede82d10d037b286d2db07b1e2ae42b93456eb35f2",
  },
  "linux-arm64": {
    name: "cdd_0.8.0_linux_arm64.tar.gz",
    sha256: "bd1403184420000a2736cdf0abaa794ecaa1a047df267d038841c42f1169b71d",
  },
  "win32-x64": {
    name: "cdd_0.8.0_windows_amd64.zip",
    sha256: "2fe1addeb64dfba94979ea9c5cbdc12063f8970108b41cb9d370af0481fd46f7",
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
