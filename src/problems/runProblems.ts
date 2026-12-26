import { defineProblem } from "./problem";

export const runTooLong = defineProblem({
  code: "X3001",
  title: "Analysis took too long",
  message: (seconds: number) => `The run took more than ${seconds} seconds.`,
  hint: "Split the file, or add it to `exclude` in cdd.config.yaml if it is generated.",
});

export const reportTooLarge = defineProblem({
  code: "X3002",
  title: "Report is too large",
  message: (mebibytes: number) => `The report is larger than ${mebibytes} MiB.`,
  hint: "Split the file, or add it to `exclude` in cdd.config.yaml if it is generated.",
});

export const binaryNotStarted = defineProblem({
  code: "X3003",
  title: "CDD binary did not start",
  message: (binaryPath: string, reason: string) => `${binaryPath} did not start: ${reason}.`,
  hint: "Check that the file exists and that you can execute it, or select another binary.",
});

export const noReadableResult = defineProblem({
  code: "X3004",
  title: "cdd gave no readable result",
  message: (exitCode: number | null) =>
    `cdd ended with the exit code ${exitCode ?? "none"}, and with no report and no error document.`,
  hint: "Read the output of cdd in the CDD Output Channel. If cdd crashed, report it to cdd-lint.",
});

export const configTimeoutReached = defineProblem({
  code: "X3005",
  title: "Timeout of the configuration elapsed",
  message: (relativePath: string) =>
    `The timeout in cdd.config.yaml elapsed before the analysis of ${relativePath} was complete.`,
  hint: "Increase `timeout` in cdd.config.yaml.",
});

export const cddFailed = defineProblem({
  code: "X3006",
  title: "cdd reported a failure",
  message: (reason: string) => reason,
  hint: "Read the output of cdd in the CDD Output Channel.",
});

export const unexpectedFailure = defineProblem({
  code: "X3007",
  title: "Unexpected error in the extension",
  message: (documentPath: string, reason: string) =>
    `The analysis of ${documentPath} failed: ${reason}`,
  hint: "Run the analysis again. If the error stays, report it with the text of the CDD Output Channel.",
});

export const pathWithComma = defineProblem({
  code: "X3008",
  title: "Path has a comma",
  message: (relativePath: string) =>
    `cdd splits its path arguments on commas, so it cannot analyze ${relativePath}.`,
  hint: "Remove the comma from the name of the folder.",
});

export const fileNotMeasured = defineProblem({
  code: "X3009",
  title: "cdd did not measure the file",
  message: (warning: string) => warning,
  hint: "Correct the file, then save it.",
});
