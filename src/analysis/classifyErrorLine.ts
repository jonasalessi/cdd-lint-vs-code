export type ErrorLineOutcome = "not-applicable" | "config-error" | "failed";

const errorLinePrefix = "cdd: ";
// cdd v0.5.0 reads the configuration with stat first, which Go names GetFileAttributesEx on
// Windows. Earlier releases started with open.
const missingConfigPrefixes = [
  "cdd: config: stat ",
  "cdd: config: GetFileAttributesEx ",
  "cdd: config: open ",
];
const configErrorPrefix = "cdd: config:";
const invalidConfigText = "is invalid:";
const notApplicableTexts = [
  "is excluded by the configuration",
  "no configured language claims this file",
  "the directory of the configuration",
];

// Classifies the last error line of a run that wrote no report.
export function classifyErrorLine(stderr: string): ErrorLineOutcome {
  const errorLine = lastErrorLineOf(stderr);
  if (notApplicableTexts.some((text) => errorLine.includes(text))) {
    return "not-applicable";
  }
  if (isMissingConfig(errorLine)) {
    return "failed";
  }
  return isConfigError(errorLine) ? "config-error" : "failed";
}

// True when cdd could not open the source file or the configuration, for example because it was
// deleted during the run.
export function isInputError(stderr: string, relativePath: string): boolean {
  const errorLine = lastErrorLineOf(stderr);
  const filePrefixes = [`cdd: ${relativePath}: `, `cdd: analyze ${relativePath}: `];
  return isMissingConfig(errorLine) || filePrefixes.some((prefix) => errorLine.startsWith(prefix));
}

function isMissingConfig(errorLine: string): boolean {
  return missingConfigPrefixes.some((prefix) => errorLine.startsWith(prefix));
}

function lastErrorLineOf(stderr: string): string {
  const errorLines = stderr.split(/\r?\n/).filter((line) => line.startsWith(errorLinePrefix));
  return errorLines.at(-1) ?? "";
}

function isConfigError(errorLine: string): boolean {
  return errorLine.startsWith(configErrorPrefix) || errorLine.includes(invalidConfigText);
}
