import * as assert from "node:assert/strict";
import * as vscode from "vscode";
import {
  copyFakeCdd,
  fakeUnit,
  installFakeCdd,
  reportOf,
  setBinaryPath,
  setFakeResponse,
  uninstallFakeCdd,
  waitForRuns,
} from "./helpers/fakeCdd";
import { replaceMessageFunctions, type ReplacedMessages } from "./helpers/messages";
import { settle, waitFor } from "./helpers/waitFor";
import {
  activateExtension,
  closeAllEditors,
  openWorkspaceFile,
  recordOf,
} from "./helpers/workspace";

function waitForState(document: vscode.TextDocument, state: string): Promise<true> {
  return waitFor(`record ${state} of ${document.fileName}`, async () =>
    (await recordOf(document))?.state === state ? true : undefined,
  );
}

suite("a cdd release newer than the tested range in cdd.binaryPath", () => {
  let messages: ReplacedMessages;

  suiteSetup(async () => {
    await activateExtension();
    await closeAllEditors();
    await installFakeCdd();
    process.env.FAKE_CDD_VERSION = "v0.7.0";
    await setBinaryPath(copyFakeCdd());
  });

  suiteTeardown(async () => {
    await closeAllEditors();
    delete process.env.FAKE_CDD_VERSION;
    await uninstallFakeCdd();
  });

  setup(() => {
    messages = replaceMessageFunctions();
  });

  teardown(async () => {
    await closeAllEditors();
    messages.restore();
  });

  test("measures the file when the report did not change", async () => {
    setFakeResponse({ stdout: reportOf("sample.ts", [fakeUnit("Order", 1)]) });

    const editor = await openWorkspaceFile("with-config", "sample.ts");
    await waitForState(editor.document, "measured");
    await vscode.commands.executeCommand("cdd.analyzeCurrentFile");
    await waitForRuns(2);
    await settle();

    await waitForState(editor.document, "measured");
    assert.deepEqual(messages.calls, []);
  });

  test("shows that the binary is not valid when the report cannot be read", async () => {
    setFakeResponse({ stdout: JSON.stringify({ blocked: false, partial: false, items: [] }) });

    const editor = await openWorkspaceFile("with-config", "sample.ts");
    // The record of the test before stays while the document is not analyzed again.
    await vscode.commands.executeCommand("cdd.analyzeCurrentFile");
    await waitForState(editor.document, "invalid-binary");
    await settle();

    assert.deepEqual(messages.calls, [
      {
        level: "error",
        message: "The configured CDD binary is not valid: unsupported-version.",
        actions: ["Select Binary", "Open Settings"],
      },
    ]);
  });
});
