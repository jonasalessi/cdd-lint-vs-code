import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

type Step = {
  id?: string;
  if?: string;
  run?: string;
  env?: Record<string, string>;
};

type Job = {
  needs?: string | string[];
  "runs-on": string;
  environment?: string;
  permissions?: Record<string, string>;
  steps: Step[];
};

type Workflow = {
  on: { push?: { tags?: string[] } };
  permissions?: Record<string, string>;
  jobs: Record<string, Job>;
};

const secretExpression = "${{ secrets.VSCE_PAT }}";

function readWorkflowText(fileName: string): string {
  return readFileSync(resolve(__dirname, "..", ".github", "workflows", fileName), "utf8");
}

function readWorkflow(fileName: string): Workflow {
  return parse(readWorkflowText(fileName)) as Workflow;
}

function jobOf(workflow: Workflow, jobName: string): Job {
  const job = workflow.jobs[jobName];
  if (job === undefined) {
    throw new Error(`The workflow has no job ${jobName}.`);
  }
  return job;
}

function runsOf(job: Job): string[] {
  return job.steps.map((step) => step.run ?? "");
}

function indexOfRun(job: Job, command: string): number {
  return runsOf(job).findIndex((run) => run.includes(command));
}

function stepWithRun(job: Job, command: string): Step {
  const step = job.steps[indexOfRun(job, command)];
  if (step === undefined) {
    throw new Error(`The job has no step that runs ${command}.`);
  }
  return step;
}

const node24ActionMajors: Record<string, number> = {
  "actions/checkout": 5,
  "actions/setup-node": 5,
  "actions/upload-artifact": 6,
  "actions/download-artifact": 7,
};

const pinnedAction = /^([^@\s]+)@[0-9a-f]{40} # v(\d+)\.\d+\.\d+$/;

// The version of a pinned action is in a comment, which the YAML parser drops.
function actionsOf(fileName: string): string[] {
  const usesLines = readWorkflowText(fileName).matchAll(/^\s*(?:- )?uses:\s*(.+)$/gm);
  return [...usesLines].map(([, action = ""]) => action.trim());
}

function runsOnNode24(action: string): boolean {
  const [, name = "", major = ""] = pinnedAction.exec(action) ?? [];
  return Number(major) >= (node24ActionMajors[name] ?? 1);
}

describe.each(["ci.yml", "release.yml"])("%s actions", (fileName) => {
  const actions = actionsOf(fileName);

  it("are pinned to a commit SHA with the version in a comment", () => {
    expect(actions).not.toHaveLength(0);
    expect(actions.filter((action) => !pinnedAction.test(action))).toEqual([]);
  });

  it("use only majors that run on Node.js 24", () => {
    expect(actions.filter((action) => !runsOnNode24(action))).toEqual([]);
  });
});

function jobsWithWritePermission(workflow: Workflow): string[] {
  return Object.entries(workflow.jobs)
    .filter(([, job]) => Object.values(job.permissions ?? {}).includes("write"))
    .map(([jobName]) => jobName);
}

describe("ci.yml", () => {
  const workflow = readWorkflow("ci.yml");

  it("is valid YAML with a verify job", () => {
    expect(jobOf(workflow, "verify").steps).not.toHaveLength(0);
  });

  it("has a read-only token", () => {
    expect(workflow.permissions).toEqual({ contents: "read" });
    expect(jobsWithWritePermission(workflow)).toEqual([]);
  });
});

describe("release.yml", () => {
  const workflow = readWorkflow("release.yml");
  const release = jobOf(workflow, "release");
  const publish = jobOf(workflow, "publish-marketplace");

  it("starts on a tag v*", () => {
    expect(workflow.on.push?.tags).toEqual(["v*"]);
  });

  it("gives write permission only to the job that uploads the VSIX", () => {
    expect(workflow.permissions).toEqual({ contents: "read" });
    expect(jobsWithWritePermission(workflow)).toEqual(["release"]);
    expect(release.permissions).toEqual({ contents: "write" });
  });

  it("compares the tag with the version of package.json before npm ci", () => {
    const tagCheckIndex = indexOfRun(release, 'if [ "$GITHUB_REF_NAME" != "v$version" ]');
    expect(tagCheckIndex).toBeGreaterThanOrEqual(0);
    expect(tagCheckIndex).toBeLessThan(indexOfRun(release, "npm ci"));
    expect(release.steps[tagCheckIndex]?.run).toContain("exit 1");
  });

  it("runs npm ci, fetch-cdd and verify in this order on ubuntu-latest", () => {
    const order = ["npm ci", "scripts/fetch-cdd.mjs", "xvfb-run -a npm run verify"].map((command) =>
      indexOfRun(release, command),
    );
    expect(release["runs-on"]).toBe("ubuntu-latest");
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((first, second) => first - second));
  });

  it("uploads the VSIX to the GitHub Release after verify", () => {
    const uploadIndex = indexOfRun(release, 'gh release upload "$GITHUB_REF_NAME" "$VSIX"');
    expect(uploadIndex).toBeGreaterThan(indexOfRun(release, "npm run verify"));
    expect(stepWithRun(release, 'echo "vsix=cdd-lint-vscode-$version.vsix"').id).toBe("version");
  });

  it("uploads the VSIX to a draft and publishes the release after the upload", () => {
    const { run = "" } = stepWithRun(release, "gh release upload");
    const order = ["gh release create", "gh release upload", "--draft=false"].map((command) =>
      run.indexOf(command),
    );
    expect(run).toContain('gh release create "$GITHUB_REF_NAME" --draft');
    expect(order).toEqual([...order].sort((first, second) => first - second));
  });

  it("runs publish-marketplace after the release job", () => {
    expect(publish.needs).toBe("release");
  });

  it("runs only publish-marketplace in the release environment", () => {
    expect(publish.environment).toBe("release");
    expect(release.environment).toBeUndefined();
  });

  it("reads VSCE_PAT into an environment variable in the first step of publish-marketplace", () => {
    const firstStep = publish.steps[0];
    expect(firstStep?.id).toBe("token");
    expect(firstStep?.env).toEqual({ VSCE_PAT: secretExpression });
    expect(firstStep?.run).toContain('echo "available=true" >> "$GITHUB_OUTPUT"');
  });

  it("publishes only when the step output says that VSCE_PAT is set", () => {
    const publishStep = stepWithRun(publish, "vsce publish --packagePath");
    expect(publishStep.if).toBe("steps.token.outputs.available == 'true'");
  });

  it("uses no secret in an if expression", () => {
    const conditions = [release, publish].flatMap((job) => job.steps.map((step) => step.if ?? ""));
    expect(conditions.filter((condition) => condition.includes("secrets"))).toEqual([]);
  });
});
