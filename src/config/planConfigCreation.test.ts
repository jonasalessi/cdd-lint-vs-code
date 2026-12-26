import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { BinaryResolution } from "@app/binary/binaryResolution";
import {
  planConfigCreation,
  rootConfigPath,
  type ConfigCreationFacts,
  type ConfigCreationPlan,
} from "./planConfigCreation";

const resolvedBinary: BinaryResolution = { kind: "resolved", binaryPath: "/usr/local/bin/cdd" };

function factsWith(overrides: Partial<ConfigCreationFacts>): ConfigCreationFacts {
  return {
    workspaceFolderPath: "/work/project",
    hasConfig: false,
    binary: resolvedBinary,
    binaryPathSetting: "",
    ...overrides,
  };
}

function actionsOf(plan: ConfigCreationPlan): string[] {
  return plan.kind === "problem" ? Object.keys(plan.notice.actions) : [];
}

describe("planConfigCreation", () => {
  it("runs cdd init in the workspace folder with the resolved binary", () => {
    expect(planConfigCreation(factsWith({}))).toEqual({
      kind: "run-init",
      binaryPath: "/usr/local/bin/cdd",
      workingDirectory: "/work/project",
      arguments: ["init"],
    });
  });

  it("never passes --force or --yes", () => {
    const plan = planConfigCreation(factsWith({}));

    expect(plan.kind === "run-init" && plan.arguments).toEqual(["init"]);
  });

  it("gives X1003 when no workspace folder is known", () => {
    expect(planConfigCreation(factsWith({ workspaceFolderPath: undefined }))).toMatchObject({
      kind: "problem",
      notice: { level: "warning", problem: { code: "X1003" } },
    });
  });

  it("gives X1004 with the path when the workspace folder has a configuration", () => {
    const plan = planConfigCreation(factsWith({ hasConfig: true }));

    expect(plan).toMatchObject({
      notice: {
        problem: {
          code: "X1004",
          message: `The file ${rootConfigPath("/work/project")} exists already.`,
        },
      },
    });
    expect(actionsOf(plan)).toEqual(["Open Configuration"]);
  });

  const release = { binaryPath: "/opt/bin/cdd", versionToken: "v0.6.0" };

  it.each<[string, BinaryResolution, string[]]>([
    ["X2001", { kind: "no-binary" }, ["Install", "Select Binary"]],
    [
      "X2002",
      { kind: "invalid-binary", failureClass: "not-cdd" },
      ["Select Binary", "Open Settings"],
    ],
    [
      "X2003",
      { kind: "outdated-binary", ...release, isConfigured: false },
      ["Install", "Select Binary"],
    ],
    ["X2004", { kind: "unsupported-binary", ...release }, ["Install", "Select Binary"]],
  ])("gives %s with its actions for the binary %j", (code, binary, actions) => {
    const plan = planConfigCreation(factsWith({ binary, binaryPathSetting: "/opt/bin/cdd" }));

    expect(plan).toMatchObject({ kind: "problem", notice: { problem: { code } } });
    expect(actionsOf(plan)).toEqual(actions);
  });
});

describe("rootConfigPath", () => {
  it("is cdd.config.yaml in the root of the workspace folder", () => {
    expect(rootConfigPath("/work/project")).toBe(join("/work/project", "cdd.config.yaml"));
  });
});
