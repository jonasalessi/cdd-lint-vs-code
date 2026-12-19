import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { supportedExtensions } from "@app/analysis/isSupportedDocument";

type SettingDeclaration = {
  type: string;
  default: unknown;
  scope: string;
};

type KeybindingDeclaration = {
  command: string;
  key: string;
  mac: string;
  when: string;
};

type Manifest = {
  extensionKind: string[];
  capabilities: {
    untrustedWorkspaces: { supported: boolean };
    virtualWorkspaces: boolean;
  };
  contributes: {
    commands: { command: string; title: string }[];
    keybindings: KeybindingDeclaration[];
    configuration: { properties: Record<string, SettingDeclaration> };
  };
};

function readManifest(): Manifest {
  const manifestPath = resolve(__dirname, "..", "package.json");
  return JSON.parse(readFileSync(manifestPath, "utf8")) as Manifest;
}

function fileExtensionPatternOf(when: string): RegExp {
  const pattern = /resourceExtname =~ \/(.+)\/$/.exec(when)?.[1];
  if (pattern === undefined) {
    throw new Error(`no resourceExtname pattern in "${when}"`);
  }
  return new RegExp(pattern);
}

describe("package.json", () => {
  const manifest = readManifest();

  it("disables the extension in an untrusted workspace", () => {
    expect(manifest.capabilities.untrustedWorkspaces.supported).toBe(false);
  });

  it("does not support virtual workspaces", () => {
    expect(manifest.capabilities.virtualWorkspaces).toBe(false);
  });

  it("runs on the workspace host", () => {
    expect(manifest.extensionKind).toEqual(["workspace"]);
  });

  it("declares cdd.binaryPath as a string setting with scope machine", () => {
    expect(manifest.contributes.configuration.properties["cdd.binaryPath"]).toMatchObject({
      type: "string",
      default: "",
      scope: "machine",
    });
  });

  it("declares cdd.showCodeLens as a boolean setting with scope window", () => {
    expect(manifest.contributes.configuration.properties["cdd.showCodeLens"]).toMatchObject({
      type: "boolean",
      default: true,
      scope: "window",
    });
  });

  it("declares cdd.showDiagnostics as a boolean setting with scope window", () => {
    expect(manifest.contributes.configuration.properties["cdd.showDiagnostics"]).toMatchObject({
      type: "boolean",
      default: true,
      scope: "window",
    });
  });

  it("declares cdd.updates as a string setting with scope machine and the default prompt", () => {
    expect(manifest.contributes.configuration.properties["cdd.updates"]).toMatchObject({
      type: "string",
      enum: ["prompt", "auto", "off"],
      default: "prompt",
      scope: "machine",
    });
  });

  it("declares the command cdd.toggleIcpDetails", () => {
    expect(manifest.contributes.commands).toContainEqual({
      command: "cdd.toggleIcpDetails",
      title: "CDD: Toggle ICP Details",
    });
  });

  it("declares the command cdd.selectBinary", () => {
    expect(manifest.contributes.commands).toContainEqual({
      command: "cdd.selectBinary",
      title: "CDD: Select Binary",
    });
  });

  it("declares the command cdd.installBinary", () => {
    expect(manifest.contributes.commands).toContainEqual({
      command: "cdd.installBinary",
      title: "CDD: Install Managed Binary",
    });
  });

  it("declares the command cdd.createConfiguration", () => {
    expect(manifest.contributes.commands).toContainEqual({
      command: "cdd.createConfiguration",
      title: "CDD: Create Configuration",
    });
  });

  it("binds cdd.analyzeCurrentFile to ctrl+alt+a, and to cmd+alt+a on macOS", () => {
    expect(manifest.contributes.keybindings).toContainEqual(
      expect.objectContaining({
        command: "cdd.analyzeCurrentFile",
        key: "ctrl+alt+a",
        mac: "cmd+alt+a",
      }),
    );
  });

  // cmd+alt+d shows or hides the Dock on macOS, so the key never reaches VS Code.
  it("binds cdd.toggleIcpDetails to ctrl+alt+d, and to shift+cmd+alt+d on macOS", () => {
    expect(manifest.contributes.keybindings).toContainEqual(
      expect.objectContaining({
        command: "cdd.toggleIcpDetails",
        key: "ctrl+alt+d",
        mac: "shift+cmd+alt+d",
      }),
    );
  });

  describe.each(manifest.contributes.keybindings)("the keybinding of $command", ({ when }) => {
    it("works only in a focused editor of a file on disk", () => {
      expect(when).toMatch(/^editorTextFocus && resourceScheme == file && /);
    });

    it.each(supportedExtensions)("works in a %s file", (extension) => {
      expect(fileExtensionPatternOf(when).test(extension)).toBe(true);
    });

    it.each([".js", ".tsx.bak", ".gox", ".kts", ".TS"])(
      "does not work in a %s file",
      (extension) => {
        expect(fileExtensionPatternOf(when).test(extension)).toBe(false);
      },
    );
  });
});
