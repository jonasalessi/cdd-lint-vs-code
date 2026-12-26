import { describe, expect, it } from "vitest";
import { installProblemOf } from "./installProblemOf";
import { checksumNotEqual } from "./installProblems";
import { logTextOf, noticeTextOf, plainText } from "./problemText";

const problem = {
  code: "E1002",
  title: "Configuration file is invalid",
  message: "cdd.config.yaml\nV3 [error]: limit",
  hint: "Correct the settings.",
  docsUrl: "https://example.com/errors.md#e1002",
};

describe("plainText", () => {
  it("does not let a quoted text add a link to a notification", () => {
    expect(plainText("[click](command:evil)")).toBe("[click] (command:evil)");
  });

  it("does not make a link by joining lines", () => {
    expect(plainText("[click]\n(https://evil.example)")).not.toContain("](");
  });

  it("cuts a long text", () => {
    expect(plainText("a".repeat(400))).toBe(`${"a".repeat(300)}…`);
  });
});

describe("noticeTextOf", () => {
  it("gives one line with the reason, the next step and the code", () => {
    expect(noticeTextOf(problem)).toBe(
      "cdd.config.yaml V3 [error]: limit. Correct the settings. (E1002)",
    );
  });
});

describe("logTextOf", () => {
  it("keeps the complete message, and adds the title, the hint and the reference", () => {
    expect(logTextOf(problem)).toBe(
      "[E1002] Configuration file is invalid: cdd.config.yaml\nV3 [error]: limit\n\n" +
        "  Hint: Correct the settings.\n  Reference: https://example.com/errors.md#e1002",
    );
  });
});

describe("installProblemOf", () => {
  it("gives the problem that a step threw", () => {
    expect(installProblemOf(checksumNotEqual.error("cdd.zip"))).toEqual(
      checksumNotEqual.of("cdd.zip"),
    );
  });

  it("gives X4005 with the reason for an error of the file system", () => {
    expect(installProblemOf(new Error("ENOSPC: no space left on device"))).toMatchObject({
      code: "X4005",
      message: "ENOSPC: no space left on device",
    });
  });
});
