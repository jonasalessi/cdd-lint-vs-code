import type { BinaryResolver } from "@app/binary/BinaryResolver";
import type { BinaryFailureClass } from "@app/binary/binaryFailureClass";
import type { OutdatedBinary, ResolvedBinary } from "@app/binary/binaryResolution";
import type { UnsupportedBinary } from "@app/binary/validateBinary";
import type { ConfigResolution, ConfigResolver } from "@app/config/ConfigResolver";
import type { DocumentRecord } from "./documentRecord";
import type { CheckRequest, CheckRun } from "./runCddCheck";

export type AnalysisTarget = {
  documentPath: string;
  workspaceFolderPath: string;
  signal: AbortSignal;
};

// The workspace folder gives the relative path that the messages of plan section 3.11 show.
export type ConfigNotice = {
  configPath: string;
  workspaceFolderPath: string;
};

export type AnalysisNotifications = {
  noBinary: () => void;
  invalidBinary: (failureClass: BinaryFailureClass) => void;
  outdatedBinary: (binary: OutdatedBinary) => void;
  unsupportedBinary: (binary: UnsupportedBinary) => void;
  configNotValid: (notice: ConfigNotice) => void;
  outputFileConfigured: (notice: ConfigNotice) => void;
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
