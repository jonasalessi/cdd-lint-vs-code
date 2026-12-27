import type { ReporterSection } from "./reporterSectionOf";

// cdd accepts no other key in reporter. Another key here can be an outputFile that this parser
// read differently from cdd.
const reporterKeys: unknown[] = ["format", "outputFile"];

// The text that names the first key that cdd does not accept, if there is one.
export function refusedReporterKey(reporters: ReporterSection[]): string | undefined {
  return reporters
    .flatMap((reporter) => [...reporter.keys()])
    .filter((key) => !reporterKeys.includes(key))
    .map(nameOf)[0];
}

function nameOf(key: unknown): string {
  return typeof key === "string"
    ? `the key reporter.${key}`
    : "a key of reporter that is not a string";
}
