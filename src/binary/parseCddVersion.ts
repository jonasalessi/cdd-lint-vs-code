import { isInSupportedRange } from "./supportedRange";

export type CddVersion =
  | { kind: "supported"; token: string; isDevBuild: boolean }
  | { kind: "unsupported-version"; token: string }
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
  return isSupportedRelease(token)
    ? { kind: "supported", token, isDevBuild: false }
    : { kind: "unsupported-version", token };
}

function isSupportedRelease(token: string): boolean {
  const match = releaseTokenPattern.exec(token);
  return match !== null && isInSupportedRange(releaseNumbersOf(match));
}

function releaseNumbersOf(match: RegExpExecArray): readonly [number, number, number] {
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}
