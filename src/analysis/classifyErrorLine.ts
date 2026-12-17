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
  if (missingConfigPrefixes.some((prefix) => errorLine.startsWith(prefix))) {
    return "failed";
  }
  return isConfigError(errorLine) ? "config-error" : "failed";
}

function lastErrorLineOf(stderr: string): string {
  const errorLines = stderr.split(/\r?\n/).filter((line) => line.startsWith(errorLinePrefix));
  return errorLines.at(-1) ?? "";
}

function isConfigError(errorLine: string): boolean {
  return errorLine.startsWith(configErrorPrefix) || errorLine.includes(invalidConfigText);
}
