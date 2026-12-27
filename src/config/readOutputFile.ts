import { isScalar } from "yaml";
import { parseConfigDocuments } from "./parseConfigDocuments";
import { refusedReporterKey } from "./refusedReporterKey";
import { reporterSectionOf } from "./reporterSectionOf";
import type { Settings } from "./settingsOf";

export type OutputFileSetting =
  { kind: "not-set" } | { kind: "set" } | { kind: "unparsable"; reason: string };

// A difference from the parser of cdd can hide an outputFile, and cdd then overwrites that file.
export function readOutputFile(configText: string): OutputFileSetting {
  try {
    return settingOf(parseConfigDocuments(configText).map(reporterSectionOf));
  } catch (error) {
    return { kind: "unparsable", reason: String(error) };
  }
}

function settingOf(reporters: Settings[]): OutputFileSetting {
  if (reporters.some(setsOutputFile)) {
    return { kind: "set" };
  }
  const refusedKey = refusedReporterKey(reporters);
  return refusedKey === undefined
    ? { kind: "not-set" }
    : { kind: "unparsable", reason: `cdd does not accept ${refusedKey}` };
}

function setsOutputFile(reporter: Settings): boolean {
  const node = reporter.get("outputFile");
  const outputFile = isScalar(node) ? node.value : node;
  return outputFile !== undefined && outputFile !== null;
}
