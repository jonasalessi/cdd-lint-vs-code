import type { ReleaseVersion } from "./releaseVersion";
import { isInSupportedRange, isNewerThanSupportedRange } from "./supportedRange";

export type CddVersion =
  | { kind: "supported"; token: string; isDevBuild: boolean }
  | { kind: "unsupported-version"; token: string; isNewer: boolean }
  | { kind: "not-cdd" };

const versionLinePattern = /^cdd (\S+)( .*)?$/;
const releaseTokenPattern = /^v(\d+)\.(\d+)\.(\d+)/;

export function parseCddVersion(stdout: string): CddVersion {
  const firstLine = stdout.split(/\r?\n/)[0] ?? "";
  const token = versionLinePattern.exec(firstLine)?.[1];
  return token === undefined ? { kind: "not-cdd" } : classifyToken(token);
}

function classifyToken(token: string): CddVersion {
  if (token.startsWith("dev")) {
    return { kind: "supported", token, isDevBuild: true };
  }
  const match = releaseTokenPattern.exec(token);
  return match === null
    ? { kind: "unsupported-version", token, isNewer: false }
    : classifyRelease(token, releaseNumbersOf(match));
}

function classifyRelease(token: string, numbers: ReleaseVersion["numbers"]): CddVersion {
  return isInSupportedRange(numbers)
    ? { kind: "supported", token, isDevBuild: false }
    : { kind: "unsupported-version", token, isNewer: isNewerThanSupportedRange(numbers) };
}

function releaseNumbersOf(match: RegExpExecArray): ReleaseVersion["numbers"] {
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}
