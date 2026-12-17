import type { BinaryResolver } from "@app/binary/BinaryResolver";
import type { ConfigResolver } from "@app/config/ConfigResolver";
import type { AnalysisStore } from "./AnalysisStore";
import type { RequestQueue } from "./requestQueue";

export type SchedulerDependencies = {
  store: AnalysisStore;
  queue: RequestQueue;
  configResolver: ConfigResolver;
  binaryResolver: BinaryResolver;
  onDidChangeConfigFile: (configPath: string) => void;
};
