import { join } from "node:path";
import type { BinaryResolution } from "@app/binary/binaryResolution";
import type { NoticeContent } from "@app/status/notice";
import { configExistsNotice, missingBinaryNotice, noFolderNotice } from "./configCreationNotice";
import { configFileName } from "./findConfig";

export type ConfigCreationFacts = {
  workspaceFolderPath: string | undefined;
  hasConfig: boolean;
  binary: BinaryResolution;
  binaryPathSetting: string;
};

export type ConfigCreationPlan =
  | { kind: "run-init"; binaryPath: string; workingDirectory: string; arguments: string[] }
  | { kind: "problem"; notice: NoticeContent };

export function rootConfigPath(workspaceFolderPath: string): string {
  return join(workspaceFolderPath, configFileName);
}

export function planConfigCreation(facts: ConfigCreationFacts): ConfigCreationPlan {
  if (facts.workspaceFolderPath === undefined) {
    return { kind: "problem", notice: noFolderNotice };
  }
  if (facts.hasConfig) {
    return {
      kind: "problem",
      notice: configExistsNotice(rootConfigPath(facts.workspaceFolderPath)),
    };
  }
  return facts.binary.kind === "resolved"
    ? runInit(facts.binary.binaryPath, facts.workspaceFolderPath)
    : { kind: "problem", notice: missingBinaryNotice(facts.binary, facts.binaryPathSetting) };
}

function runInit(binaryPath: string, workingDirectory: string): ConfigCreationPlan {
  return { kind: "run-init", binaryPath, workingDirectory, arguments: ["init"] };
}
