import { describe, expect, it } from "vitest";
import {
  brewAdvice,
  goInstallAdvice,
  installScriptAdvice,
  releasePageAdvice,
  upgradeAdviceOf,
} from "./upgradeAdvice";

describe("upgradeAdviceOf", () => {
  it.each([
    ["/opt/homebrew/bin/cdd", "/Users/ana", brewAdvice],
    ["/usr/local/Cellar/cdd/0.4.0/bin/cdd", "/Users/ana", brewAdvice],
    ["/home/linuxbrew/.linuxbrew/bin/cdd", "/home/ana", brewAdvice],
    ["/home/ana/.local/bin/cdd", "/home/ana", installScriptAdvice],
    ["/home/ana/go/bin/cdd", "/home/ana", goInstallAdvice],
    ["C:\\Users\\ana\\go\\bin\\cdd.exe", "C:\\Users\\ana", goInstallAdvice],
    ["/usr/local/bin/cdd", "/home/ana", releasePageAdvice],
    ["/home/bob/.local/bin/cdd", "/home/ana", releasePageAdvice],
  ])("gives the advice for %s", (binaryPath, homeDir, advice) => {
    expect(upgradeAdviceOf({ binaryPath, realPath: binaryPath, homeDir })).toBe(advice);
  });

  it("gives the brew advice for a link into the Cellar of an Intel Mac", () => {
    const installed = {
      binaryPath: "/usr/local/bin/cdd",
      realPath: "/usr/local/Cellar/cdd/0.6.0/bin/cdd",
      homeDir: "/Users/ana",
    };

    expect(upgradeAdviceOf(installed)).toBe(brewAdvice);
  });

  it("names the three upgrade ways of cdd-lint", () => {
    expect(brewAdvice).toContain("brew upgrade cdd");
    expect(installScriptAdvice).toContain("install script");
    expect(goInstallAdvice).toContain("go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest");
  });
});
