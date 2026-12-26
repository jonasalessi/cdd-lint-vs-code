import * as assert from "node:assert/strict";
import { copyFakeCdd, installFakeCdd, setBinaryPath, uninstallFakeCdd } from "./helpers/fakeCdd";
import { replaceMessageFunctions, type ReplacedMessages } from "./helpers/messages";
import { settle, waitFor } from "./helpers/waitFor";
import {
  activateExtension,
  closeAllEditors,
  openWorkspaceFile,
  recordOf,
} from "./helpers/workspace";

suite("a cdd release that is no longer supported", () => {
  let messages: ReplacedMessages;
  let binaryPath: string;

  suiteSetup(async () => {
    await activateExtension();
    await closeAllEditors();
    await installFakeCdd();
    messages = replaceMessageFunctions();
    process.env.FAKE_CDD_VERSION = "v0.6.0";
    binaryPath = copyFakeCdd();
    await setBinaryPath(binaryPath);
  });

  suiteTeardown(async () => {
    await closeAllEditors();
    messages.restore();
    delete process.env.FAKE_CDD_VERSION;
    await uninstallFakeCdd();
  });

  test("asks one time for an update", async () => {
    const { document } = await openWorkspaceFile("with-config", "sample.ts");
    await waitFor("record outdated-binary", async () =>
      (await recordOf(document))?.state === "outdated-binary" ? true : undefined,
    );
    await openWorkspaceFile("with-config", "methods.go");
    await settle();

    assert.deepEqual(messages.calls, [
      {
        level: "warning",
        message:
          "CDD Lint no longer supports versions earlier than v0.7.0, and you have v0.6.0 at " +
          `${binaryPath}. Please update cdd to see your ICP scores. (X2003)`,
        actions: ["Select Binary", "Open Settings", "Learn More"],
      },
    ]);
  });
});
