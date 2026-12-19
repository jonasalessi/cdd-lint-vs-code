import { parseConfigDocuments } from "./parseConfigDocuments";
import { reporterSectionOf, type ReporterSection } from "./reporterSectionOf";

export type OutputFileSetting =
  { kind: "not-set" } | { kind: "set" } | { kind: "unparsable"; reason: string };

// cdd accepts no other key in reporter. Another key here can be an outputFile that this parser
// read differently from cdd.
const reporterKeys = ["format", "outputFile"];

// A difference from the parser of cdd can hide an outputFile, and cdd then overwrites that file.
export function readOutputFile(configText: string): OutputFileSetting {
  try {
    return settingOf(parseConfigDocuments(configText).map(reporterSectionOf));
  } catch (error) {
    return { kind: "unparsable", reason: String(error) };
  }
}

function settingOf(reporters: ReporterSection[]): OutputFileSetting {
  if (reporters.some(setsOutputFile)) {
    return { kind: "set" };
  }
  const unknownKey = reporters.flatMap(Object.keys).find((key) => !reporterKeys.includes(key));
  return unknownKey === undefined
    ? { kind: "not-set" }
    : { kind: "unparsable", reason: `cdd does not accept the key reporter.${unknownKey}` };
}

function setsOutputFile({ outputFile }: ReporterSection): boolean {
  return outputFile !== undefined && outputFile !== null;
}
