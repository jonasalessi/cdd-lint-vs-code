// A line of cdd_<version>_checksums.txt: "<sha256>  <asset name>". A "*" marks binary mode.
const checksumLinePattern = /^([0-9a-f]{64}) [ *](\S+)$/;

export function checksumOf(checksumsFile: string, assetName: string): string | undefined {
  return checksumsFile
    .split(/\r?\n/)
    .map((line) => checksumLinePattern.exec(line.trim()))
    .find((match) => match?.[2] === assetName)?.[1];
}
