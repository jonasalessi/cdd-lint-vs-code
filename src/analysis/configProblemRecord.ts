import type { ConfigResolution } from "@app/config/ConfigResolver";
import type { AnalysisNotifications } from "./analysisDependencies";
import { recordOfState, type DocumentRecord } from "./documentRecord";

export type ConfigProblem = Exclude<ConfigResolution, { kind: "resolved" }>;

export function recordOfConfigProblem(
  config: ConfigProblem,
  workspaceFolderPath: string,
  notify: AnalysisNotifications,
): DocumentRecord {
  if (config.kind === "no-config") {
    return recordOfState("no-config");
  }
  const notice = { configPath: config.configPath, workspaceFolderPath };
  if (config.kind === "output-file-configured") {
    notify.outputFileConfigured(notice);
    return recordOfState("output-file-configured");
  }
  notify.configNotValid(notice);
  return recordOfState("error");
}
