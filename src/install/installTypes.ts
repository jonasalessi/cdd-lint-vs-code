import type { ExecFileFunction } from "@app/binary/validateBinary";
import type { Problem } from "@app/problems/problem";
import type { DownloadProgress, HttpsGetFunction } from "./downloadTypes";
import type { AssetTable, InstallAsset } from "./selectAsset";

export type InstallDependencies = {
  storageDir: string;
  platform: NodeJS.Platform;
  httpsGet: HttpsGetFunction;
  execFile: ExecFileFunction;
};

export type InstallRequest = {
  asset: InstallAsset;
  signal: AbortSignal;
  onProgress?: (progress: DownloadProgress) => void;
};

export type InstallOutcome =
  { kind: "installed" } | { kind: "cancelled" } | { kind: "failed"; problem: Problem };

export type InstallProgress = {
  signal: AbortSignal;
  report: (progress: DownloadProgress) => void;
};

export type InstallTask = (progress: InstallProgress) => Promise<InstallOutcome>;

export type InstallUi = {
  showProblem: (problem: Problem) => void;
  showInformation: (message: string) => void;
  askInModalDialog: (message: string, action: string) => PromiseLike<string | undefined>;
  askAfterFailure: (message: string, actions: string[]) => PromiseLike<string | undefined>;
  runWithProgress: (title: string, task: InstallTask) => PromiseLike<InstallOutcome>;
  selectBinary: () => void;
  openLink: (url: string) => void;
};

export type InstallFlow = InstallDependencies & {
  arch: string;
  ui: InstallUi;
  onInstalled: () => void;
  assets?: AssetTable;
};
