import type { BinaryFailureClass } from "@app/binary/binaryFailureClass";
import type { OutdatedBinary } from "@app/binary/binaryResolution";
import type { UnsupportedBinary } from "@app/binary/validateBinary";
import type { Problem } from "@app/problems/problem";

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
  configNotValid: (notice: ConfigNotice, problem: Problem) => void;
  outputFileConfigured: (notice: ConfigNotice) => void;
};
