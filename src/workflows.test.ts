import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

// actionlint checks the syntax of the workflows in CI. These tests hold only the
// rules that a wrong edit breaks without an error.

type Job = {
  environment?: string;
  env?: Record<string, string>;
  permissions?: Record<string, string>;
  steps: { run?: string }[];
};

type Workflow = {
  permissions?: Record<string, string>;
  jobs: Record<string, Job>;
};

function readWorkflowText(fileName: string): string {
  return readFileSync(resolve(__dirname, "..", ".github", "workflows", fileName), "utf8");
}

function readWorkflow(fileName: string): Workflow {
  return parse(readWorkflowText(fileName)) as Workflow;
}

function jobNamesWhere(workflow: Workflow, matches: (job: Job) => boolean): string[] {
  return Object.entries(workflow.jobs)
    .filter(([, job]) => matches(job))
    .map(([jobName]) => jobName);
}

function hasWritePermission(job: Job): boolean {
  return Object.values(job.permissions ?? {}).includes("write");
}

const writePermissions: Record<string, Record<string, Job["permissions"]>> = {
  "ci.yml": { coverage: { contents: "read", "id-token": "write" } },
  "release.yml": {
    release: { contents: "write" },
    "publish-marketplace": { contents: "read", "id-token": "write" },
    "publish-open-vsx": { contents: "read", "id-token": "write" },
  },
};

function scriptOf(workflow: Workflow, jobName: string): string {
  return (workflow.jobs[jobName]?.steps ?? []).map((step) => step.run ?? "").join("\n");
}

function expectInOrder(script: string, commands: string[]): void {
  const found = commands
    .filter((command) => script.includes(command))
    .sort((first, second) => script.indexOf(first) - script.indexOf(second));
  expect(found).toEqual(commands);
}

const pinnedAction = /^[^@\s]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/;

// The version of a pinned action is in a comment, which the YAML parser drops.
function actionsOf(fileName: string): string[] {
  const usesLines = readWorkflowText(fileName).matchAll(/^\s*(?:- )?uses:\s*(.+)$/gm);
  return [...usesLines].map(([, action = ""]) => action.trim());
}

describe.each(["ci.yml", "release.yml"])("%s", (fileName) => {
  it("pins each action to a commit SHA with the version in a comment", () => {
    const actions = actionsOf(fileName);
    expect(actions).not.toHaveLength(0);
    expect(actions.filter((action) => !pinnedAction.test(action))).toEqual([]);
  });

  it("gives write permission only to the job that needs it", () => {
    const workflow = readWorkflow(fileName);
    const jobNames = jobNamesWhere(workflow, hasWritePermission);
    expect(workflow.permissions).toEqual({ contents: "read" });
    expect(
      Object.fromEntries(jobNames.map((name) => [name, workflow.jobs[name]?.permissions])),
    ).toEqual(writePermissions[fileName]);
  });
});

describe("release.yml", () => {
  const workflow = readWorkflow("release.yml");
  const script = scriptOf(workflow, "release");

  it("runs only the publish jobs in the release environment", () => {
    const jobNames = jobNamesWhere(workflow, (job) => job.environment === "release");
    expect(jobNames).toEqual(["publish-marketplace", "publish-open-vsx"]);
  });

  it("stops when the tag is not equal to the package version", () => {
    expectInOrder(script, ['if [ "$GITHUB_REF_NAME" != "v$version" ]', "exit 1", "npm ci"]);
  });

  it("verifies, uploads the VSIX to a draft, then publishes the release", () => {
    expectInOrder(script, [
      "npm run verify",
      'gh release create "$GITHUB_REF_NAME" --draft',
      'gh release upload "$GITHUB_REF_NAME" "$VSIX"',
      "--draft=false",
    ]);
  });
});

describe.each([
  ["publish-marketplace", 'npx vsce publish --oidc --packagePath "$VSIX"'],
  ["publish-open-vsx", 'npx ovsx publish --trusted-publishing --packagePath "$VSIX"'],
])("the job %s of release.yml", (jobName, publishCommand) => {
  const workflow = readWorkflow("release.yml");
  const job = workflow.jobs[jobName];
  const steps = job?.steps ?? [];

  it("publishes with OIDC the VSIX of the job release, and runs no install script", () => {
    expect(job?.env).toEqual({ VSIX: "${{ needs.release.outputs.vsix }}" });
    expect(steps.flatMap((step) => step.run ?? [])).toEqual([
      "npm ci --ignore-scripts",
      publishCommand,
    ]);
  });

  it("reads no secret", () => {
    expect(JSON.stringify(workflow)).not.toMatch(/\bsecrets\b/);
  });

  it("fails on a wrong setup, and never skips the publication", () => {
    const keys = [job ?? {}, ...steps].flatMap((part) => Object.keys(part));
    expect(keys).not.toContain("if");
    expect(keys).not.toContain("continue-on-error");
  });
});
