import { describe, expect, it } from "vitest";
import { problemOfFailure } from "./problemOfFailure";
import { parseFailure } from "./runFailure";

const docsUrl = "https://github.com/jonasalessi/cdd-lint/blob/main/docs/errors.md#e2001";

describe("problemOfFailure", () => {
  it("keeps the texts and the link of the error document of cdd", () => {
    const texts = {
      code: "E2001",
      title: "Permission denied",
      message: "open order.ts",
      hint: "Check the permissions.",
    };
    const failure = parseFailure(JSON.stringify({ error: { ...texts, docs_url: docsUrl } }));

    expect(failure && problemOfFailure(failure)).toEqual({ ...texts, docsUrl });
  });

  it("gives X3006 for a failure that has only a message", () => {
    expect(problemOfFailure({ message: "order.ts: no such file" })).toMatchObject({
      code: "X3006",
      title: "cdd reported a failure",
      message: "order.ts: no such file",
    });
  });

  it.each([
    "https://evil.example/errors.md",
    "https://github.com/jonasalessi/cdd-lint.evil.example/",
    "https://github.com/jonasalessi/cdd-lint/../../evil/repo",
    "https://github.com/jonasalessi/cdd-lint/%2e%2e/%2e%2e/evil/repo",
    "https://github.com/jonasalessi/cdd-lint/..\\..\\evil\\repo",
    "https://github.com@evil.example/jonasalessi/cdd-lint/",
    "command:workbench.action.terminal.new",
    "not a link",
  ])("does not use the link %s", (link) => {
    const problem = problemOfFailure({ message: "x", docs_url: link });

    expect(problem.docsUrl).toContain("/cdd-lint-vs-code/blob/main/docs/errors.md#x3006");
  });
});
