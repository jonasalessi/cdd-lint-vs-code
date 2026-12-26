import type { BinaryResolver } from "@app/binary/BinaryResolver";
import type { ResolvedBinary } from "@app/binary/binaryResolution";
import type { ConfigResolution, ConfigResolver } from "@app/config/ConfigResolver";
import type { AnalysisNotifications } from "./analysisNotifications";
import type { DocumentRecord } from "./documentRecord";
import type { CheckRequest, CheckRun } from "./runCddCheck";

export type AnalysisTarget = {
  documentPath: string;
  workspaceFolderPath: string;
  signal: AbortSignal;
};

export type AnalysisLog = {
  info: (message: string) => void;
  error: (message: string) => void;
};

export type AnalysisDependencies = {
  configResolver: Pick<ConfigResolver, "resolve">;
  binaryResolver: Pick<BinaryResolver, "resolve" | "clearCache">;
  runCheck: (request: CheckRequest) => Promise<CheckRun>;
  notify: AnalysisNotifications;
  log: AnalysisLog;
};

export type AnalysisResult = { kind: "record"; record: DocumentRecord } | { kind: "aborted" };

export type ResolvedConfig = ConfigResolution & { kind: "resolved" };

export type ResolvedRun = {
  target: AnalysisTarget;
  config: ResolvedConfig;
  binary: ResolvedBinary;
};
