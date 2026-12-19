export type InstalledBinary = {
  binaryPath: string;
  // The file that binaryPath links to. Homebrew links <prefix>/bin/cdd to a file in its Cellar.
  realPath: string;
  homeDir: string;
};

export const brewAdvice = "Upgrade it with `brew upgrade cdd`.";
export const installScriptAdvice = "Upgrade it with the cdd-lint install script.";
export const goInstallAdvice =
  "Upgrade it with `go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest`.";
export const releasePageAdvice =
  "Upgrade it from https://github.com/jonasalessi/cdd-lint/releases.";

const brewPathParts = ["/Cellar/", "/homebrew/", "/linuxbrew/"];

// How the user upgrades a binary that the extension does not manage, from where it is installed.
export function upgradeAdviceOf(installed: InstalledBinary): string {
  const binaryPath = toPosix(installed.binaryPath);
  if (isFromBrew(binaryPath) || isFromBrew(toPosix(installed.realPath))) {
    return brewAdvice;
  }
  if (binaryPath.startsWith(`${toPosix(installed.homeDir)}/.local/bin/`)) {
    return installScriptAdvice;
  }
  return binaryPath.includes("/go/bin/") ? goInstallAdvice : releasePageAdvice;
}

function isFromBrew(path: string): boolean {
  return brewPathParts.some((part) => path.includes(part));
}

function toPosix(path: string): string {
  return path.split("\\").join("/");
}
