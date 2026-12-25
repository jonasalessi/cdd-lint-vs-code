import type { UpdateInstall } from "./applyUpdate";
import type { UpdateState } from "./updateSchedule";

export type UpdateMode = "prompt" | "auto" | "off";

export type UpdateFlow = UpdateInstall & {
  mode: UpdateMode;
  homeDir: string;
  state: UpdateState;
  now: () => number;
  resolveBinaryPath: () => Promise<string | undefined>;
  getBinaryPathSetting: () => string;
  ask: (message: string, actions: string[]) => PromiseLike<string | undefined>;
};

export type CurrentBinary = { binaryPath: string; versionToken: string };
