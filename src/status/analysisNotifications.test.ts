import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import type { AnalysisNotifications } from "@app/analysis/analysisNotifications";
import { configNotValid } from "@app/problems/configProblems";
import { createAnalysisNotifications, resetConfigNotifications } from "./analysisNotifications";
import type { NotificationUi } from "./notice";
import { NotifyOnce } from "./notifyOnce";

type ShownMessage = { level: "warning" | "error"; message: string; actions: string[] };

const workspaceFolderPath = join("/", "workspace");
const configPath = join(workspaceFolderPath, "app", "cdd.config.yaml");
const otherConfigPath = join(workspaceFolderPath, "lib", "cdd.config.yaml");
const relativeConfigPath = join("app", "cdd.config.yaml");
const configNotice = { configPath, workspaceFolderPath };
const configProblem = configNotValid.of("cdd.config.yaml", "bad indentation at line 3");
const otherConfigNotice = { configPath: otherConfigPath, workspaceFolderPath };

function answersAreHandled(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

describe("the analysis notifications", () => {
  let shownMessages: ShownMessage[];
  let commandCalls: string[][];
  let openedFiles: string[];
  let openedLinks: string[];
  let noBinaryCalls: number;
  let binaryPathSetting: string;
  let answer: string | undefined;
  let once: NotifyOnce;
  let notify: AnalysisNotifications;

  function showAs(level: ShownMessage["level"]) {
    return (message: string, ...actions: string[]) => {
      shownMessages.push({ level, message, actions });
      return Promise.resolve(answer);
    };
  }

  function uiFake(): NotificationUi {
    return {
      showWarning: showAs("warning"),
      showError: showAs("error"),
      runCommand: (...call) => void commandCalls.push(call),
      openFile: (path) => void openedFiles.push(path),
      openLink: (url) => void openedLinks.push(url),
    };
  }

  beforeEach(() => {
    shownMessages = [];
    commandCalls = [];
    openedFiles = [];
    openedLinks = [];
    noBinaryCalls = 0;
    binaryPathSetting = "/opt/not-cdd";
    answer = undefined;
    once = new NotifyOnce();
    notify = createAnalysisNotifications({
      ui: uiFake(),
      once,
      getBinaryPathSetting: () => binaryPathSetting,
      notifyNoBinary: () => (noBinaryCalls += 1),
      canInstall: true,
    });
  });

  function notificationsWithNoInstall(): AnalysisNotifications {
    return createAnalysisNotifications({
      ui: uiFake(),
      once,
      getBinaryPathSetting: () => binaryPathSetting,
      notifyNoBinary: () => {},
      canInstall: false,
    });
  }

  it("passes no-binary to the install prompt", () => {
    notify.noBinary();

    expect(noBinaryCalls).toBe(1);
    expect(shownMessages).toEqual([]);
  });

  describe("outdated-binary", () => {
    const binary = { binaryPath: "/opt/bin/cdd", versionToken: "v0.6.0", isConfigured: false };
    const message =
      "CDD Lint no longer supports versions earlier than v0.7.0, and you have v0.6.0 at /opt/bin/cdd. Please update cdd to see your ICP scores. (X2003)";

    it("asks for an update and names both versions and the path", () => {
      notify.outdatedBinary(binary);

      expect(shownMessages).toEqual([
        { level: "warning", message, actions: ["Install", "Select Binary", "Learn More"] },
      ]);
    });

    it("offers to change the setting for the binary in cdd.binaryPath", () => {
      notify.outdatedBinary({ ...binary, isConfigured: true });

      expect(shownMessages).toEqual([
        { level: "warning", message, actions: ["Select Binary", "Open Settings", "Learn More"] },
      ]);
    });

    it("shows one message for each binary and version", () => {
      notify.outdatedBinary(binary);
      notify.outdatedBinary(binary);
      notify.outdatedBinary({ ...binary, versionToken: "v0.5.0" });

      expect(shownMessages).toHaveLength(2);
    });

    it("offers no installation on a platform with no prebuilt binary", () => {
      notificationsWithNoInstall().outdatedBinary(binary);

      expect(shownMessages.map((shown) => shown.actions)).toEqual([
        ["Select Binary", "Learn More"],
      ]);
    });
  });

  describe("unsupported-binary", () => {
    const binary = { binaryPath: "/opt/bin/cdd", versionToken: "v0.9.0" };

    it("names the version, the path and the supported range, with two actions", () => {
      notify.unsupportedBinary(binary);

      expect(shownMessages).toEqual([
        {
          level: "error",
          message:
            "CDD v0.9.0 at /opt/bin/cdd is not supported. This extension needs cdd v0.7.0 or later and earlier than v0.9.0. Install the managed binary, select another binary, or update the extension. (X2004)",
          actions: ["Install", "Select Binary", "Learn More"],
        },
      ]);
    });

    it.each([
      ["Install", "cdd.installBinary"],
      ["Select Binary", "cdd.selectBinary"],
    ])("runs the command of %s", async (action, commandId) => {
      answer = action;

      notify.unsupportedBinary(binary);
      await answersAreHandled();

      expect(commandCalls).toEqual([[commandId]]);
    });

    it("shows one error for each binary and version", () => {
      notify.unsupportedBinary(binary);
      notify.unsupportedBinary(binary);
      notify.unsupportedBinary({ ...binary, versionToken: "v0.10.0" });

      expect(shownMessages).toHaveLength(2);
    });

    it("offers no installation on a platform with no prebuilt binary", () => {
      notificationsWithNoInstall().unsupportedBinary(binary);

      expect(shownMessages.map((shown) => shown.actions)).toEqual([
        ["Select Binary", "Learn More"],
      ]);
    });
  });

  describe("invalid-binary", () => {
    it("tells the path, the reason, the next step and the code", () => {
      notify.invalidBinary("not-cdd");

      expect(shownMessages).toEqual([
        {
          level: "error",
          message:
            "The CDD binary /opt/not-cdd is not valid: the file is not the cdd binary. Select another binary, or clear cdd.binaryPath to find cdd automatically. (X2002)",
          actions: ["Select Binary", "Open Settings", "Learn More"],
        },
      ]);
    });

    it("shows one error for each value of the setting", () => {
      notify.invalidBinary("not-cdd");
      notify.invalidBinary("not-cdd");
      binaryPathSetting = "/opt/missing";
      notify.invalidBinary("not-found");
      notify.invalidBinary("not-found");

      expect(shownMessages).toHaveLength(2);
      expect(shownMessages[1]?.message).toContain("/opt/missing is not valid: the file does not");
    });

    it("runs cdd.selectBinary for Select Binary", async () => {
      answer = "Select Binary";

      notify.invalidBinary("not-cdd");
      await answersAreHandled();

      expect(commandCalls).toEqual([["cdd.selectBinary"]]);
    });

    it("opens the settings at cdd.binaryPath for Open Settings", async () => {
      answer = "Open Settings";

      notify.invalidBinary("not-cdd");
      await answersAreHandled();

      expect(commandCalls).toEqual([["workbench.action.openSettings", "cdd.binaryPath"]]);
    });

    it("runs no command when the user closes the notification", async () => {
      notify.invalidBinary("not-cdd");
      await answersAreHandled();

      expect(commandCalls).toEqual([]);
    });
  });

  describe("a configuration that is not valid", () => {
    const message = `The CDD configuration ${relativeConfigPath} is not valid: cdd.config.yaml: bad indentation at line 3. Correct the file, then save it. (X1001)`;

    it("shows an error with the path relative to the workspace folder", () => {
      notify.configNotValid(configNotice, configProblem);

      expect(shownMessages).toEqual([
        { level: "error", message, actions: ["Open Configuration", "Show Output", "Learn More"] },
      ]);
    });

    it("shows one error for each configuration file", () => {
      notify.configNotValid(configNotice, configProblem);
      notify.configNotValid(configNotice, configProblem);
      notify.configNotValid(otherConfigNotice, configProblem);

      expect(shownMessages).toHaveLength(2);
    });

    it("shows the error again after trigger 5 for that file", () => {
      notify.configNotValid(configNotice, configProblem);
      resetConfigNotifications(once, configPath);
      notify.configNotValid(configNotice, configProblem);

      expect(shownMessages).toHaveLength(2);
    });

    it("stays silent after trigger 5 for another file", () => {
      notify.configNotValid(configNotice, configProblem);
      resetConfigNotifications(once, otherConfigPath);
      notify.configNotValid(configNotice, configProblem);

      expect(shownMessages).toHaveLength(1);
    });

    it("runs cdd.showOutput for Show Output", async () => {
      answer = "Show Output";

      notify.configNotValid(configNotice, configProblem);
      await answersAreHandled();

      expect(commandCalls).toEqual([["cdd.showOutput"]]);
    });
  });

  describe("the actions of a configuration notification", () => {
    it("opens the configuration file for Open Configuration", async () => {
      answer = "Open Configuration";

      notify.configNotValid(configNotice, configProblem);
      notify.outputFileConfigured(otherConfigNotice);
      await answersAreHandled();

      expect(openedFiles).toEqual([configPath, otherConfigPath]);
    });

    it("opens the reference of cdd for an error that cdd explains", async () => {
      answer = "Learn More";
      const docsUrl = "https://github.com/jonasalessi/cdd-lint/blob/main/docs/errors.md#e1002";

      notify.configNotValid(configNotice, { ...configProblem, code: "E1002", docsUrl });
      await answersAreHandled();

      expect(openedLinks).toEqual([docsUrl]);
      expect(commandCalls).toEqual([]);
    });
  });

  describe("reporter.outputFile is set", () => {
    const message = `CDD cannot analyze files in the editor while reporter.outputFile is set in ${relativeConfigPath}. Remove reporter.outputFile from the file. (X1002)`;

    it("shows a warning that opens the file", () => {
      notify.outputFileConfigured(configNotice);

      expect(shownMessages).toEqual([
        { level: "warning", message, actions: ["Open Configuration", "Learn More"] },
      ]);
    });

    it("shows one warning for each configuration file", () => {
      notify.outputFileConfigured(configNotice);
      notify.outputFileConfigured(configNotice);
      notify.outputFileConfigured(otherConfigNotice);

      expect(shownMessages).toHaveLength(2);
    });

    it("shows the warning again after trigger 5 for that file", () => {
      notify.outputFileConfigured(configNotice);
      resetConfigNotifications(once, configPath);
      notify.outputFileConfigured(configNotice);

      expect(shownMessages).toHaveLength(2);
    });

    it("is independent of the error of the same configuration file", () => {
      notify.configNotValid(configNotice, configProblem);
      notify.outputFileConfigured(configNotice);

      expect(shownMessages.map((shown) => shown.level)).toEqual(["error", "warning"]);
    });
  });
});
