import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as binaryProblems from "./binaryProblems";
import * as configProblems from "./configProblems";
import * as installProblems from "./installProblems";
import type { Problem } from "./problem";
import * as runProblems from "./runProblems";
import * as updateProblems from "./updateProblems";

type DocumentedProblem = Pick<Problem, "code" | "title" | "hint">;

const problems = [binaryProblems, configProblems, installProblems, runProblems, updateProblems]
  .flatMap((group) => Object.values<DocumentedProblem>(group))
  .map(({ code, title, hint }) => ({ code, title, hint }));

const reference = readFileSync(resolve(__dirname, "../../docs/errors.md"), "utf8");
const documentedCodes = [...reference.matchAll(/^### (X\d{4})$/gm)].map((match) => match[1]);

describe("the error reference", () => {
  it("documents each code one time, and no other code", () => {
    expect(documentedCodes.sort()).toEqual(problems.map(({ code }) => code).sort());
  });

  it.each(problems)("has the title of $code below its heading", ({ code, title }) => {
    expect(reference).toContain(`### ${code}\n\n**${title}**\n`);
  });

  it.each(problems)("$code has a next step that is a sentence", ({ hint }) => {
    expect(hint).toMatch(/^[A-Z].+\.$/);
  });
});
