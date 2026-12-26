import type { ConfigResolution } from "@app/config/ConfigResolver";
import { configFileName } from "@app/config/findConfig";
import { configNotValid } from "@app/problems/configProblems";
import type { AnalysisNotifications } from "./analysisNotifications";
import { recordOfProblem, recordOfState, type DocumentRecord } from "./documentRecord";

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
  const problem = configNotValid.of(configFileName, config.reason);
  notify.configNotValid(notice, problem);
  return recordOfProblem(problem);
}
